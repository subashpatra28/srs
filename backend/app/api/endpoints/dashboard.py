from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from datetime import date, timedelta
from time import monotonic
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.models.attendance import Attendance
from app.models.leave import LeaveApplication, LeaveBalance
from app.schemas.dashboard_schema import *
from app.core.config import settings

router = APIRouter(prefix="/api/v1/dashboard", tags=["Dashboard"])

LEAVE_LABELS = {"sick": "Sick Leave", "casual": "Casual Leave", "annual": "Annual Leave", "unpaid": "Unpaid Leave"}
LEAVE_COLORS = {"sick": "#f59e0b", "casual": "#3b82f6", "annual": "#10b981", "unpaid": "#6b7280"}

_dashboard_cache: dict[tuple[int, str, int | None], tuple[float, DashboardData]] = {}


def clear_dashboard_cache() -> None:
    """Clear short-lived dashboard responses (used by tests and maintenance jobs)."""
    _dashboard_cache.clear()

@router.get("", response_model=DashboardData)
def get_dashboard(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    ttl = max(0.0, settings.DASHBOARD_CACHE_TTL_SECONDS)
    department = getattr(user, "department", None)
    cache_key = (user.id, user.role, department.id if department else None)
    cached = _dashboard_cache.get(cache_key)
    now = monotonic()
    if ttl and cached and now - cached[0] < ttl:
        return cached[1]

    today = date.today()

    today_att = db.query(Attendance).filter(Attendance.user_id == user.id, Attendance.date == today).first()

    month_records = db.query(Attendance).filter(
        Attendance.user_id == user.id, Attendance.date >= today.replace(day=1)
    ).all()

    balances = db.query(LeaveBalance).filter(LeaveBalance.user_id == user.id, LeaveBalance.year == today.year).all()

    pending = db.query(LeaveApplication).filter(
        LeaveApplication.user_id == user.id, LeaveApplication.status == "Pending"
    ).order_by(LeaveApplication.applied_date.desc()).limit(5).all()

    recent = db.query(Attendance).filter(Attendance.user_id == user.id).order_by(Attendance.date.desc()).limit(7).all()

    upcoming = db.query(LeaveApplication).filter(
        LeaveApplication.user_id == user.id, LeaveApplication.status == "Approved",
        LeaveApplication.start_date >= today
    ).order_by(LeaveApplication.start_date).limit(5).all()

    response = DashboardData(
        user=DashboardUser(id=user.id, name=f"{user.first_name} {user.last_name}", role=user.role, avatar=user.avatar or ""),
        todayAttendance=TodayAttendance(
            status=today_att.status if today_att else "absent",
            checkInTime=today_att.check_in.strftime("%H:%M") if today_att and today_att.check_in else None,
            checkOutTime=today_att.check_out.strftime("%H:%M") if today_att and today_att.check_out else None,
            workingHours=today_att.working_hours if today_att else None,
        ),
        monthSummary=MonthAttendanceSummary(
            present=sum(1 for a in month_records if a.status == "present"),
            absent=sum(1 for a in month_records if a.status == "absent"),
            halfDay=sum(1 for a in month_records if a.status == "half-day"),
            onLeave=sum(1 for a in month_records if a.status == "on-leave"),
            totalWorkingDays=len(month_records),
        ),
        leaveBalances=[
            LeaveBalanceOut(type=b.leave_type, label=LEAVE_LABELS[b.leave_type], used=b.used, total=b.total, color=LEAVE_COLORS[b.leave_type])
            for b in balances
        ],
        pendingLeaves=[
            LeaveApplicationOut(id=str(l.id), leaveType=l.leave_type, fromDate=l.start_date.isoformat(),
                toDate=l.end_date.isoformat(), days=l.days, reason=l.reason, status=l.status,
                appliedOn=l.applied_date.isoformat())
            for l in pending
        ],
        recentAttendance=[
            AttendanceRecordOut(id=str(a.id), date=a.date.isoformat(), day=a.date.strftime("%A"),
                status=a.status, checkIn=a.check_in.strftime("%H:%M") if a.check_in else None,
                checkOut=a.check_out.strftime("%H:%M") if a.check_out else None, workingHours=a.working_hours)
            for a in recent
        ],
        upcomingLeaves=[
            UpcomingLeaveOut(id=str(u.id), leaveType=u.leave_type, fromDate=u.start_date.isoformat(),
                toDate=u.end_date.isoformat(), days=u.days)
            for u in upcoming
        ],
    )
    if ttl:
        _dashboard_cache[cache_key] = (now, response)
    return response
