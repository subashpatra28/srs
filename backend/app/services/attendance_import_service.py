# app/services/attendance_import_service.py
import openpyxl
from datetime import datetime, date, time
from calendar import monthrange
from sqlalchemy.orm import Session
from app.models.user import User
from app.models.attendance import Attendance

STATUS_MAP = {
    "P": "present",
    "A": "absent",
    "WO": "weekend",
    "H": "holiday",
    "½P": "half-day",
    "HD": "half-day",   # some exports use HD instead of ½P
}

LATE_CUTOFF = time(9, 0)  # adjust to match your system settings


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


def import_monthly_report(file_path: str, db: Session) -> dict:
    wb = openpyxl.load_workbook(file_path, data_only=True)
    ws = wb.active

    month, year = parse_month_year(ws)
    days_in_month = monthrange(year, month)[1]

    created = 0
    updated = 0
    skipped_no_user = []
    skipped_no_status = 0

    row = 5  # first employee block starts here
    max_row = ws.max_row

    while row <= max_row:
        emp_code_cell = ws.cell(row=row, column=1).value
        if emp_code_cell is None or "Emp. Code" not in str(emp_code_cell):
            row += 1
            continue  # keep scanning until we find a valid block start

        emp_code = str(ws.cell(row=row, column=2).value).strip()

        status_row = row + 1
        intime_row = row + 2
        outtime_row = row + 3

        # ✅ Look up the user by device code
        user = db.query(User).filter(User.device_emp_code == emp_code).first()
        if not user:
            skipped_no_user.append(emp_code)
            row += 4
            continue

        for day in range(1, days_in_month + 1):
            col = day + 1  # column B (=2) is Day 1

            status_raw = ws.cell(row=status_row, column=col).value
            if status_raw is None or str(status_raw).strip() == "":
                skipped_no_status += 1
                continue

            status_code = str(status_raw).strip()
            mapped_status = STATUS_MAP.get(status_code)
            if not mapped_status:
                continue  # unknown code — skip rather than guess

            check_in = normalize_time(ws.cell(row=intime_row, column=col).value)
            check_out = normalize_time(ws.cell(row=outtime_row, column=col).value)

            # Auto-detect "late" if present but checked in after cutoff
            if mapped_status == "present" and check_in and check_in > LATE_CUTOFF:
                mapped_status = "late"

            att_date = date(year, month, day)
            working_hours = compute_working_hours(check_in, check_out)

            existing = db.query(Attendance).filter(
                Attendance.user_id == user.id, Attendance.date == att_date
            ).first()

            if existing:
                existing.status = mapped_status
                existing.check_in = check_in
                existing.check_out = check_out
                existing.working_hours = working_hours
                existing.remarks = "Imported from device report"
                updated += 1
            else:
                record = Attendance(
                    user_id=user.id, date=att_date, status=mapped_status,
                    check_in=check_in, check_out=check_out,
                    working_hours=working_hours, remarks="Imported from device report"
                )
                db.add(record)
                created += 1

        row += 4  # move to next employee block

    db.commit()

    return {
        "month": month,
        "year": year,
        "recordsCreated": created,
        "recordsUpdated": updated,
        "skippedNoUserMatch": skipped_no_user,
        "skippedEmptyStatus": skipped_no_status,
    }