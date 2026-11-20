from fastapi import APIRouter, Depends, Query, HTTPException, Header
from sqlalchemy.orm import Session
from typing import Optional
from datetime import date, datetime
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.permissions import require_permission
from app.core.config import settings as app_settings
from app.models.audit import AuditLog
from app.models.user import User
from app.models.attendance import Attendance
from app.models.device import Device
from app.models.holiday import Holiday
from app.models.attendance_regularization import AttendanceRegularization
from app.models.shift_assignment import ShiftAssignment
from app.models.shift import Shift
from app.services.geofence import within_geofence
from app.services.device_auth import valid_device_api_key
from app.schemas.attendance_schema import *
from fastapi import UploadFile, File
import tempfile, shutil
from app.services.attendance_import_service import import_monthly_report
from app.services.attendance_rules import calculate_working_hours, classify_check_in, early_departure_minutes
from app.services.notification_service import create_notification, send_notification_email
from app.core.permissions import require_permission

router = APIRouter(prefix="/api/v1/attendance", tags=["Attendance"])


def _regularization_out(item: AttendanceRegularization, employee: User) -> dict:
    return {"id": item.id, "employeeId": employee.employee_id, "employeeName": f"{employee.first_name} {employee.last_name}",
            "date": item.attendance_date.isoformat(), "checkIn": item.requested_check_in,
            "checkOut": item.requested_check_out, "reason": item.reason, "status": item.status,
            "reviewNote": item.review_note, "createdAt": item.created_at.isoformat() if item.created_at else None}


@router.post("/regularization")
def request_regularization(payload: dict, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    try:
        requested_date = date.fromisoformat(payload["date"])
    except (KeyError, ValueError) as exc:
        raise HTTPException(400, "date must use YYYY-MM-DD") from exc
    reason = str(payload.get("reason", "")).strip()[:2000]
    if not reason:
        raise HTTPException(400, "reason is required")
    existing = db.query(AttendanceRegularization).filter(AttendanceRegularization.user_id == user.id,
                                                         AttendanceRegularization.attendance_date == requested_date,
                                                         AttendanceRegularization.status == "Pending").first()
    if existing:
        return _regularization_out(existing, user)
    item = AttendanceRegularization(user_id=user.id,
        attendance_id=(db.query(Attendance.id).filter(Attendance.user_id == user.id, Attendance.date == requested_date).scalar()),
        attendance_date=requested_date, requested_check_in=payload.get("checkIn"), requested_check_out=payload.get("checkOut"), reason=reason)
    db.add(item)
    db.add(AuditLog(user_id=user.id, user_name=f"{user.first_name} {user.last_name}", user_role=user.role,
                    action="attendance.regularization_requested", table_affected="attendance_regularizations",
                    details={"date": requested_date.isoformat()}))
    db.commit(); db.refresh(item)
    return _regularization_out(item, user)


@router.get("/regularization/me")
def my_regularizations(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return [_regularization_out(item, user) for item in db.query(AttendanceRegularization).filter(AttendanceRegularization.user_id == user.id).order_by(AttendanceRegularization.created_at.desc()).all()]


@router.get("/regularization/pending")
def pending_regularizations(manager: User = Depends(require_permission("attendance:correct")), db: Session = Depends(get_db)):
    query = db.query(AttendanceRegularization, User).join(User, AttendanceRegularization.user_id == User.id).filter(AttendanceRegularization.status == "Pending")
    if manager.role == "Manager":
        query = query.filter(User.department == manager.department)
    return [_regularization_out(item, employee) for item, employee in query.order_by(AttendanceRegularization.created_at).all()]


@router.post("/regularization/{request_id}/review")
def review_regularization(request_id: int, payload: dict, manager: User = Depends(require_permission("attendance:correct")), db: Session = Depends(get_db)):
    item = db.get(AttendanceRegularization, request_id)
    if not item or item.status != "Pending":
        raise HTTPException(404, "Pending regularization request not found")
    employee = db.get(User, item.user_id)
    if manager.role == "Manager" and employee.department != manager.department:
        raise HTTPException(403, "Managers can only review department attendance")
    decision = payload.get("decision")
    if decision not in {"Approved", "Rejected"}:
        raise HTTPException(400, "decision must be Approved or Rejected")
    if decision == "Approved":
        record = db.get(Attendance, item.attendance_id) if item.attendance_id else None
        if not record:
            record = Attendance(user_id=item.user_id, date=item.attendance_date, status="present")
            db.add(record); db.flush()
        try:
            check_in = datetime.strptime(item.requested_check_in, "%H:%M") if item.requested_check_in else None
            check_out = datetime.strptime(item.requested_check_out, "%H:%M") if item.requested_check_out else None
        except ValueError as exc:
            raise HTTPException(400, "Requested times must use HH:MM format") from exc
        record.check_in = datetime.combine(record.date, check_in.time()) if check_in else None
        record.check_out = datetime.combine(record.date, check_out.time()) if check_out else None
        record.status = "present"
        record.remarks = f"Regularized: {item.reason}"
        record.working_hours = calculate_working_hours(record.check_in, record.check_out)[0] if record.check_in and record.check_out else None
    item.status = decision; item.reviewer_id = manager.id; item.review_note = str(payload.get("note", ""))[:2000] or None; item.reviewed_at = datetime.utcnow()
    db.add(AuditLog(user_id=manager.id, user_name=f"{manager.first_name} {manager.last_name}", user_role=manager.role,
                    action="attendance.regularization_reviewed", table_affected="attendance_regularizations",
                    details={"requestId": request_id, "decision": decision}))
    db.commit()
    return _regularization_out(item, employee)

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
    limit: int = Query(100, ge=1, le=1000), offset: int = Query(0, ge=0),
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    q = db.query(Attendance).filter(Attendance.user_id == user.id)
    if fromDate: q = q.filter(Attendance.date >= fromDate)
    if toDate: q = q.filter(Attendance.date <= toDate)
    records = q.order_by(Attendance.date.desc()).offset(offset).limit(limit).all()
    return [record_to_out(a, user) for a in records]

@router.get("/team", response_model=list[AttendanceRecordOut])
def team_attendance(
    fromDate: Optional[date] = None, toDate: Optional[date] = None,
    employeeId: Optional[str] = None, departmentId: Optional[str] = None,
    limit: int = Query(100, ge=1, le=1000), offset: int = Query(0, ge=0),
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

    return [record_to_out(a, u) for a, u in q.order_by(Attendance.date.desc()).offset(offset).limit(limit).all()]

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
def record_event(payload: CheckEventRequest, x_device_api_key: Optional[str] = Header(default=None), db: Session = Depends(get_db)):
    if payload.eventType not in ("IN", "OUT"):
        raise HTTPException(400, "eventType must be IN or OUT")
    device = db.query(Device).filter(Device.device_id == payload.deviceId, Device.status == "Active").first()
    if not device:
        raise HTTPException(401, "Unknown or inactive device")
    if not valid_device_api_key(device.api_key, x_device_api_key, device.api_key_hash):
        raise HTTPException(401, "Invalid device API key")
    if not within_geofence(device, payload.latitude, payload.longitude):
        raise HTTPException(403, "Attendance event is outside the device geofence")

    emp = db.query(User).filter(User.employee_id == payload.employeeId).first()
    if not emp:
        raise HTTPException(404, "Unknown employee code")

    att_date = payload.timestamp.date()
    record = db.query(Attendance).filter(Attendance.user_id == emp.id, Attendance.date == att_date).first()

    if payload.eventType == "IN":
        if not record:
            holidays = {item.holiday_date for item in db.query(Holiday).all()}
            assignment = db.query(ShiftAssignment).filter(ShiftAssignment.user_id == emp.id,
                ShiftAssignment.effective_from <= att_date,
                (ShiftAssignment.effective_to.is_(None) | (ShiftAssignment.effective_to >= att_date))).order_by(ShiftAssignment.effective_from.desc()).first()
            shift = db.get(Shift, assignment.shift_id) if assignment else None
            status = classify_check_in(payload.timestamp, holidays,
                                       shift.start_time if shift else None,
                                       shift.grace_minutes if shift else 0)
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
                assignment = db.query(ShiftAssignment).filter(ShiftAssignment.user_id == emp.id,
                    ShiftAssignment.effective_from <= att_date,
                    (ShiftAssignment.effective_to.is_(None) | (ShiftAssignment.effective_to >= att_date))).order_by(ShiftAssignment.effective_from.desc()).first()
                shift = db.get(Shift, assignment.shift_id) if assignment else None
                scheduled_minutes = None
                if shift:
                    scheduled_minutes = int((datetime.combine(att_date, shift.end_time) - datetime.combine(att_date, shift.start_time)).total_seconds() // 60)
                    if scheduled_minutes < 0:
                        scheduled_minutes += 24 * 60
                # Keep the structured overtime annotation on the attendance row.
                if scheduled_minutes is not None:
                    from app.services.attendance_rules import overtime_minutes
                    extra_minutes = overtime_minutes(record.check_in, record.check_out, scheduled_minutes,
                                                     minimum_minutes=app_settings.OVERTIME_MIN_MINUTES,
                                                     maximum_minutes=app_settings.OVERTIME_MAX_MINUTES,
                                                     rounding_minutes=app_settings.OVERTIME_ROUNDING_MINUTES)
                    if extra_minutes:
                        record.remarks = (record.remarks or "").replace("; overtime", "") + f"; overtime {extra_minutes // 60}h {extra_minutes % 60}m"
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
