from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from typing import Optional
from datetime import date, datetime
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.permissions import require_permission
from app.models.audit import AuditLog
from app.models.user import User
from app.models.attendance import Attendance
from app.models.device import Device
from app.schemas.attendance_schema import *
from fastapi import UploadFile, File
import tempfile, shutil
from app.services.attendance_import_service import import_monthly_report
from app.services.attendance_rules import calculate_working_hours, classify_check_in, early_departure_minutes
from app.services.notification_service import create_notification, send_notification_email
from app.core.permissions import require_permission

router = APIRouter(prefix="/api/v1/attendance", tags=["Attendance"])

STATUS_COLORS = {"present":"#10b981","absent":"#ef4444","late":"#f59e0b",
                  "half-day":"#8b5cf6","on-leave":"#3b82f6","holiday":"#6b7280","weekend":"#9ca3af"}

def record_to_out(a: Attendance, emp: User) -> AttendanceRecordOut:
    return AttendanceRecordOut(
        id=str(a.id), employeeId=emp.employee_id, employeeName=f"{emp.first_name} {emp.last_name}",
        date=a.date.isoformat(), day=a.date.strftime("%A"),
        checkIn=a.check_in.strftime("%H:%M") if a.check_in else None,
        checkOut=a.check_out.strftime("%H:%M") if a.check_out else None,
        workingHours=a.working_hours, status=a.status, remarks=a.remarks or ""
    )

@router.get("/me", response_model=list[AttendanceRecordOut])
def my_attendance(
    fromDate: Optional[date] = None, toDate: Optional[date] = None,
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    q = db.query(Attendance).filter(Attendance.user_id == user.id)
    if fromDate: q = q.filter(Attendance.date >= fromDate)
    if toDate: q = q.filter(Attendance.date <= toDate)
    records = q.order_by(Attendance.date.desc()).all()
    return [record_to_out(a, user) for a in records]

@router.get("/team", response_model=list[AttendanceRecordOut])
def team_attendance(
    fromDate: Optional[date] = None, toDate: Optional[date] = None,
    employeeId: Optional[str] = None, departmentId: Optional[str] = None,
    manager: User = Depends(require_permission("attendance:read:team")), db: Session = Depends(get_db)
):
    q = db.query(Attendance, User).join(User, Attendance.user_id == User.id)
    if manager.role == "Manager":
        q = q.filter(User.department == manager.department)
    if departmentId:
        q = q.filter(User.department == departmentId)
    if employeeId:
        q = q.filter(User.employee_id == employeeId)
    if fromDate: q = q.filter(Attendance.date >= fromDate)
    if toDate: q = q.filter(Attendance.date <= toDate)

    return [record_to_out(a, u) for a, u in q.all()]

@router.get("/reports", response_model=ReportDataOut)
def attendance_reports(
    fromDate: date, toDate: date,
    employeeId: Optional[str] = None,
    manager: User = Depends(require_permission("reports:read")), db: Session = Depends(get_db)
):
    q = db.query(Attendance, User).join(User, Attendance.user_id == User.id)\
        .filter(Attendance.date >= fromDate, Attendance.date <= toDate)
    if employeeId:
        q = q.filter(User.employee_id == employeeId)
    rows = q.all()

    total = len(rows)
    present = sum(1 for a,_ in rows if a.status == "present")
    absent = sum(1 for a,_ in rows if a.status == "absent")
    late = sum(1 for a,_ in rows if a.status == "late")
    half = sum(1 for a,_ in rows if a.status == "half-day")
    leave = sum(1 for a,_ in rows if a.status == "on-leave")

    summary = AttendanceSummaryOut(
        totalDays=total, presentDays=present, absentDays=absent,
        lateDays=late, halfDays=half, leaveDays=leave, averageHours="7h 45m"
    )
    chart = [
    ChartPoint(
        name=k,
        value=v,
        color=STATUS_COLORS[k.lower().replace(" ", "-")]
    )
    for k, v in {
        "Present": present,
        "Absent": absent,
        "Late": late,
        "Half Day": half,
        "On Leave": leave,
    }.items()
]

    return ReportDataOut(summary=summary, chartData=chart, records=[record_to_out(a,u) for a,u in rows])


@router.put("/{attendance_id}/correct", response_model=AttendanceRecordOut)
def correct_attendance(
    attendance_id: int,
    payload: AttendanceCorrectionRequest,
    manager: User = Depends(require_permission("attendance:correct")),
    db: Session = Depends(get_db),
):
    record = db.query(Attendance).get(attendance_id)
    if not record:
        raise HTTPException(404, "Attendance record not found")

    employee = db.query(User).get(record.user_id)
    if not employee:
        raise HTTPException(404, "Employee not found")
    if manager.role == "Manager" and manager.department != employee.department:
        raise HTTPException(403, "Managers can only correct department attendance")

    try:
        check_in = datetime.strptime(payload.checkIn, "%H:%M") if payload.checkIn else None
        check_out = datetime.strptime(payload.checkOut, "%H:%M") if payload.checkOut else None
    except ValueError as exc:
        raise HTTPException(400, "Times must use HH:MM format") from exc

    if check_in and check_out and check_out < check_in:
        raise HTTPException(400, "Check-out must be after check-in")

    record.check_in = datetime.combine(record.date, check_in.time()) if check_in else None
    record.check_out = datetime.combine(record.date, check_out.time()) if check_out else None
    record.status = payload.status
    record.remarks = payload.remarks
    if record.check_in and record.check_out:
        record.working_hours, _ = calculate_working_hours(record.check_in, record.check_out)
    else:
        record.working_hours = None

    db.add(AuditLog(
        user_id=manager.id,
        user_name=f"{manager.first_name} {manager.last_name}",
        user_role=manager.role,
        action="attendance.corrected",
        table_affected="attendance",
        details={"attendanceId": attendance_id, "employeeId": employee.employee_id},
    ))
    create_notification(
        db,
        user_id=employee.id,
        notification_type="attendance",
        priority="medium",
        title="Attendance record updated",
        message=f"Your attendance for {record.date.isoformat()} was corrected by {manager.first_name} {manager.last_name}.",
        action_url="/attendance",
        metadata={"attendanceId": str(attendance_id), "date": record.date.isoformat()},
    )
    send_notification_email(
        db, employee, "attendance", "Attendance record updated",
        f"Your attendance for {record.date.isoformat()} was corrected by {manager.first_name} {manager.last_name}.",
    )
    db.commit()
    db.refresh(record)
    return record_to_out(record, employee)


# ---------- DEVICE INTEGRATION ENDPOINT (called by attendance device, not React) ----------
@router.post("/integration/events")
def record_event(payload: CheckEventRequest, db: Session = Depends(get_db)):
    if payload.eventType not in ("IN", "OUT"):
        raise HTTPException(400, "eventType must be IN or OUT")
    device = db.query(Device).filter(Device.device_id == payload.deviceId, Device.status == "Active").first()
    if not device:
        raise HTTPException(401, "Unknown or inactive device")

    emp = db.query(User).filter(User.employee_id == payload.employeeId).first()
    if not emp:
        raise HTTPException(404, "Unknown employee code")

    att_date = payload.timestamp.date()
    record = db.query(Attendance).filter(Attendance.user_id == emp.id, Attendance.date == att_date).first()

    if payload.eventType == "IN":
        if not record:
            status = classify_check_in(payload.timestamp)
            record = Attendance(user_id=emp.id, date=att_date, check_in=payload.timestamp,
                                 status=status, device_id=device.device_id)
            db.add(record)
    elif payload.eventType == "OUT":
        if record:
            record.check_out = payload.timestamp
            if record.check_in:
                record.working_hours, duration_status = calculate_working_hours(
                    record.check_in, record.check_out
                )
                if duration_status == "half-day":
                    record.status = duration_status
                early_minutes = early_departure_minutes(record.check_out)
                if early_minutes:
                    record.remarks = (record.remarks or "").replace("; early departure", "")
                    record.remarks = (record.remarks or "") + (
                        f"; early departure {early_minutes // 60}h {early_minutes % 60}m"
                    )

    device.last_sync = datetime.utcnow()
    db.commit()
    return {"message": "Event processed"}
@router.post("/import")
async def import_attendance_report(
    file: UploadFile = File(...),
    admin: User = Depends(require_permission("attendance:manage")),
    db: Session = Depends(get_db)
):
    if not file.filename.endswith((".xlsx", ".xls")):
        raise HTTPException(400, "Only Excel files (.xlsx, .xls) are supported")

    with tempfile.NamedTemporaryFile(delete=False, suffix=".xlsx") as tmp:
        shutil.copyfileobj(file.file, tmp)
        tmp_path = tmp.name

    try:
        result = import_monthly_report(tmp_path, db)
    except Exception as e:
        raise HTTPException(500, f"Failed to process file: {str(e)}")

    return {
        "message": "Import completed",
        **result
    }
