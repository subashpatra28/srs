# app/services/attendance_import_service.py
import openpyxl
from datetime import datetime, date, time
from calendar import monthrange
from sqlalchemy.orm import Session
from app.models.user import User
from app.models.attendance import Attendance
from app.models.leave import LeaveBalance
from app.core.security import hash_password
from app.services.attendance_rules import classify_check_in, early_departure_minutes, overtime_minutes

STATUS_MAP = {
    "P": "present",
    "A": "absent",
    "WO": "weekend",
    "H": "holiday",
    "½P": "half-day",
    "HD": "half-day",   # some exports use HD instead of ½P
}

def parse_month_year(ws) -> tuple[int, int]:
    """
    Extracts month/year from the header row, e.g. 'May 01 2026  To  May 31 2026'
    """
    header_text = ws.cell(row=2, column=1).value or ""
    for cell in ws[2]:
        if cell.value and isinstance(cell.value, str) and "To" in cell.value:
            header_text = cell.value
            break
    # Fallback: scan row 2 for any date-looking string
    parts = header_text.split()
    # crude parse: "May 01 2026 To May 31 2026"
    month_name = parts[0]
    year = int(parts[2])
    month = datetime.strptime(month_name, "%B").month
    return month, year


def normalize_time(value) -> time | None:
    """Handles both datetime.time objects and 'HH:MM' strings from Excel."""
    if value is None or value == "":
        return None
    if isinstance(value, time):
        return value
    if isinstance(value, datetime):
        return value.time()
    if isinstance(value, str):
        try:
            return datetime.strptime(value.strip(), "%H:%M").time()
        except ValueError:
            return None
    return None


def compute_working_hours(check_in: time, check_out: time) -> str | None:
    if not check_in or not check_out:
        return None
    dt_in = datetime.combine(date.today(), check_in)
    dt_out = datetime.combine(date.today(), check_out)
    delta = dt_out - dt_in
    if delta.total_seconds() < 0:
        return None
    hrs, rem = divmod(int(delta.total_seconds()), 3600)
    mins = rem // 60
    return f"{hrs}h {mins}m"


def extract_employee_name(ws, row: int) -> str:
    """Find the value following 'Emp. Name:' in an employee block header."""
    for col in range(1, ws.max_column + 1):
        value = ws.cell(row=row, column=col).value
        if value and "Emp. Name" in str(value):
            for name_col in range(col + 1, ws.max_column + 1):
                name = ws.cell(row=row, column=name_col).value
                if name and str(name).strip():
                    return str(name).strip()
    return "Imported Employee"


def extract_employee_code(ws, row: int) -> str | None:
    """Find the first non-empty cell after the Emp. Code label."""
    for col in range(1, ws.max_column + 1):
        value = ws.cell(row=row, column=col).value
        if value and "Emp. Code" in str(value):
            for code_col in range(col + 1, ws.max_column + 1):
                code = ws.cell(row=row, column=code_col).value
                if code is not None and str(code).strip():
                    return str(code).strip()
            return None
    return None


def split_name(full_name: str) -> tuple[str, str]:
    parts = full_name.split()
    return (parts[0], " ".join(parts[1:]) or "Employee") if parts else ("Imported", "Employee")


def import_monthly_report(file_path: str, db: Session) -> dict:
    wb = openpyxl.load_workbook(file_path, data_only=True)
    ws = wb.active

    month, year = parse_month_year(ws)
    days_in_month = monthrange(year, month)[1]

    created = 0
    updated = 0
    skipped_no_user = []
    skipped_no_status = 0
    skipped_unknown_status = []
    invalid_time_values = []
    overtime_records = 0
    users_created = 0
    pending_attendance = {}

    row = 5  # first employee block starts here
    max_row = ws.max_row

    while row <= max_row:
        emp_code_cell = next(
            (ws.cell(row=row, column=col).value for col in range(1, ws.max_column + 1)
             if ws.cell(row=row, column=col).value and "Emp. Code" in str(ws.cell(row=row, column=col).value)),
            None,
        )
        if emp_code_cell is None:
            row += 1
            continue  # keep scanning until we find a valid block start

        emp_code = extract_employee_code(ws, row)
        if not emp_code:
            row += 4
            continue
        emp_name = extract_employee_name(ws, row)

        status_row = row + 1
        intime_row = row + 2
        outtime_row = row + 3

        # ✅ Look up the user by device code
        user = db.query(User).filter(User.device_emp_code == emp_code).first()
        if not user:
            first_name, last_name = split_name(emp_name)
            employee_id = emp_code
            email = f"{emp_code}@imported.local"
            user = db.query(User).filter(User.employee_id == employee_id).first()
            if not user:
                user = User(
                    employee_id=employee_id,
                    email=email,
                    password_hash=hash_password("Welcome@123"),
                    first_name=first_name,
                    last_name=last_name,
                    role="Employee",
                    department="Unassigned",
                    status="Active",
                    join_date=date(year, month, 1),
                    device_emp_code=emp_code,
                )
                db.add(user)
                db.flush()
                for leave_type, total in [("sick", 10), ("casual", 10), ("annual", 15), ("unpaid", 0)]:
                    db.add(LeaveBalance(user_id=user.id, leave_type=leave_type, total=total, used=0, year=year))
                users_created += 1
            elif not user.device_emp_code:
                user.device_emp_code = emp_code

        for day in range(1, days_in_month + 1):
            col = day + 1  # column B (=2) is Day 1

            status_raw = ws.cell(row=status_row, column=col).value
            if status_raw is None or str(status_raw).strip() == "":
                skipped_no_status += 1
                continue

            status_code = str(status_raw).strip()
            mapped_status = STATUS_MAP.get(status_code)
            if not mapped_status:
                skipped_unknown_status.append({"employeeId": emp_code, "day": day, "value": status_code})
            if not mapped_status:
                continue  # unknown code — skip rather than guess

            check_in = normalize_time(ws.cell(row=intime_row, column=col).value)
            check_out = normalize_time(ws.cell(row=outtime_row, column=col).value)

            if ws.cell(row=intime_row, column=col).value and not check_in:
                invalid_time_values.append({"employeeId": emp_code, "day": day, "field": "checkIn"})
            if ws.cell(row=outtime_row, column=col).value and not check_out:
                invalid_time_values.append({"employeeId": emp_code, "day": day, "field": "checkOut"})

            att_date = date(year, month, day)
            if mapped_status == "present" and check_in:
                mapped_status = classify_check_in(datetime.combine(att_date, check_in))
            working_hours = compute_working_hours(check_in, check_out)
            # PostgreSQL columns are timestamps, so combine Excel times with
            # the report date before persisting them.
            check_in_timestamp = datetime.combine(att_date, check_in) if check_in else None
            check_out_timestamp = datetime.combine(att_date, check_out) if check_out else None
            remarks = "Imported from device report"
            if check_in_timestamp and check_out_timestamp:
                extra_minutes = overtime_minutes(check_in_timestamp, check_out_timestamp)
                if extra_minutes:
                    overtime_records += 1
                    remarks += f"; overtime {extra_minutes // 60}h {extra_minutes % 60}m"
                early_minutes = early_departure_minutes(check_out_timestamp)
                if early_minutes:
                    remarks += f"; early departure {early_minutes // 60}h {early_minutes % 60}m"

            attendance_key = (user.id, att_date)
            existing = pending_attendance.get(attendance_key)
            if existing is None:
                existing = db.query(Attendance).filter(
                    Attendance.user_id == user.id, Attendance.date == att_date
                ).first()

            if existing:
                existing.status = mapped_status
                existing.check_in = check_in_timestamp
                existing.check_out = check_out_timestamp
                existing.working_hours = working_hours
                existing.remarks = remarks
                updated += 1
            else:
                record = Attendance(
                    user_id=user.id, date=att_date, status=mapped_status,
                    check_in=check_in_timestamp, check_out=check_out_timestamp,
                    working_hours=working_hours, remarks=remarks
                )
                db.add(record)
                pending_attendance[attendance_key] = record
                created += 1

        row += 4  # move to next employee block

    db.commit()

    return {
        "month": month,
        "year": year,
        "usersCreated": users_created,
        "recordsCreated": created,
        "recordsUpdated": updated,
        "skippedNoUserMatch": skipped_no_user,
        "skippedEmptyStatus": skipped_no_status,
        "skippedUnknownStatus": skipped_unknown_status,
        "invalidTimeValues": invalid_time_values,
        "overtimeRecords": overtime_records,
    }
