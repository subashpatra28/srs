from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from typing import Optional
from datetime import date, time, datetime
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.models.attendance import Attendance
from app.models.device import Device
from app.schemas.attendance_schema import *
from fastapi import UploadFile, File
import tempfile, shutil
from app.services.attendance_import_service import import_monthly_report
from app.core.dependencies import require_admin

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
    manager: User = Depends(require_admin), db: Session = Depends(get_db)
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
    manager: User = Depends(require_admin), db: Session = Depends(get_db)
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


# ---------- DEVICE INTEGRATION ENDPOINT (called by attendance device, not React) ----------
@router.post("/integration/events")
def record_event(payload: CheckEventRequest, db: Session = Depends(get_db)):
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
            late_cutoff = time(10, 0)   # ✅ updated from 9:00 to 10:00
            status = "late" if payload.timestamp.time() > late_cutoff else "present"
            record = Attendance(user_id=emp.id, date=att_date, check_in=payload.timestamp,
                                 status=status, device_id=device.device_id)
            db.add(record)
    elif payload.eventType == "OUT":
        if record:
            record.check_out = payload.timestamp
            if record.check_in:
                delta = record.check_out - record.check_in
                hrs, rem = divmod(delta.seconds, 3600)
                mins = rem // 60
                record.working_hours = f"{hrs}h {mins}m"
                if delta.total_seconds() < 4*3600:
                    record.status = "half-day"

    device.last_sync = datetime.utcnow()
    db.commit()
    return {"message": "Event processed"}
@router.post("/import")
async def import_attendance_report(
    file: UploadFile = File(...),
    admin: User = Depends(require_admin),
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
