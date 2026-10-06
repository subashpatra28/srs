from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from datetime import date
from app.core.database import get_db
from app.core.dependencies import require_manager_or_admin
from app.models.user import User
from app.models.attendance import Attendance
from app.models.leave import LeaveApplication
from app.schemas.reports_schema import *

router = APIRouter(prefix="/api/v1/reports", tags=["Reports"])

@router.get("/attendance-summary", response_model=AttendanceSummaryOut)
def attendance_summary(manager: User = Depends(require_manager_or_admin), db: Session = Depends(get_db)):
    today = date.today()
    total_employees = db.query(User).filter(User.status == "Active").count()
    today_records = db.query(Attendance).filter(Attendance.date == today).all()

    present = sum(1 for a in today_records if a.status == "present")
    absent = sum(1 for a in today_records if a.status == "absent")
    late = sum(1 for a in today_records if a.status == "late")
    leave = sum(1 for a in today_records if a.status == "on-leave")

    rate = round((present/total_employees)*100, 1) if total_employees else 0

    return AttendanceSummaryOut(totalEmployees=total_employees, presentToday=present,
        absentToday=absent, lateToday=late, attendanceRate=rate, onLeave=leave)

@router.get("/departments", response_model=list[DepartmentStatsOut])
def department_stats(manager: User = Depends(require_manager_or_admin), db: Session = Depends(get_db)):
    departments = [d[0] for d in db.query(User.department).distinct().all() if d[0]]
    results = []
    today = date.today()
    for dept in departments:
        users = db.query(User).filter(User.department == dept, User.status == "Active").all()
        user_ids = [u.id for u in users]
        present_today = db.query(Attendance).filter(Attendance.user_id.in_(user_ids), Attendance.date == today, Attendance.status == "present").count()
        leaves = db.query(LeaveApplication).filter(LeaveApplication.user_id.in_(user_ids)).count()

        rate = round((present_today/len(users))*100,1) if users else 0
        results.append(DepartmentStatsOut(
            department=dept, totalEmployees=len(users), presentToday=present_today,
            attendanceRate=rate, totalLeaves=leaves, leaveUtilization=0, averageWorkHours=8.0
        ))
    return results

@router.get("/leave-report", response_model=LeaveReportOut)
def leave_report(manager: User = Depends(require_manager_or_admin), db: Session = Depends(get_db)):
    all_leaves = db.query(LeaveApplication).all()
    by_type = {"sick":0,"casual":0,"annual":0,"unpaid":0}
    for l in all_leaves:
        by_type[l.leave_type] += l.days

    return LeaveReportOut(
        totalRequests=len(all_leaves),
        pendingRequests=sum(1 for l in all_leaves if l.status=="Pending"),
        approvedRequests=sum(1 for l in all_leaves if l.status=="Approved"),
        rejectedRequests=sum(1 for l in all_leaves if l.status=="Rejected"),
        totalLeaveDays=sum(l.days for l in all_leaves),
        byType=by_type
    )

@router.get("/export")
def export_report(format: str = "csv", manager: User = Depends(require_manager_or_admin), db: Session = Depends(get_db)):
    import pandas as pd
    from fastapi.responses import StreamingResponse
    import io

    records = db.query(Attendance).all()
    df = pd.DataFrame([{"date": r.date, "status": r.status, "checkIn": r.check_in, "checkOut": r.check_out} for r in records])

    buf = io.StringIO()
    df.to_csv(buf, index=False)
    buf.seek(0)
    return StreamingResponse(iter([buf.getvalue()]), media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=report.csv"})