# app/api/endpoints/settings.py
from fastapi import APIRouter, Depends, Request
from fastapi.responses import StreamingResponse
import csv
import io
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.permissions import require_permission
from app.models.user import User
from app.models.settings import SystemSettings
from app.models.audit import AuditLog
from app.schemas.settings_schema import SystemSettingsOut, AuditLogOut

router = APIRouter(prefix="/api/v1/settings", tags=["Settings"])

@router.get("/system", response_model=SystemSettingsOut)
def get_settings(admin: User = Depends(require_permission("settings:manage")), db: Session = Depends(get_db)):
    s = db.query(SystemSettings).first()
    if not s:
        s = SystemSettings()
        db.add(s); db.commit(); db.refresh(s)
    return SystemSettingsOut(
        workingHoursStart=s.working_hours_start, workingHoursEnd=s.working_hours_end,
        lateMarkThreshold=s.late_mark_threshold, halfDayThreshold=s.half_day_threshold,
        annualLeaveAllocation=s.annual_leave_allocation, sickLeaveAllocation=s.sick_leave_allocation,
        casualLeaveAllocation=s.casual_leave_allocation, emailNotificationsEnabled=s.email_notifications_enabled,
        timezone=s.timezone, weekStartDay=s.week_start_day, overtimeEnabled=s.overtime_enabled,
        overtimeRate=float(s.overtime_rate)
    )

@router.put("/system", response_model=SystemSettingsOut)
def update_settings(payload: SystemSettingsOut, admin: User = Depends(require_permission("settings:manage")), db: Session = Depends(get_db)):
    s = db.query(SystemSettings).first()
    s.working_hours_start = payload.workingHoursStart
    s.working_hours_end = payload.workingHoursEnd
    s.late_mark_threshold = payload.lateMarkThreshold
    s.half_day_threshold = payload.halfDayThreshold
    s.annual_leave_allocation = payload.annualLeaveAllocation
    s.sick_leave_allocation = payload.sickLeaveAllocation
    s.casual_leave_allocation = payload.casualLeaveAllocation
    s.email_notifications_enabled = payload.emailNotificationsEnabled
    s.timezone = payload.timezone
    s.week_start_day = payload.weekStartDay
    s.overtime_enabled = payload.overtimeEnabled
    s.overtime_rate = payload.overtimeRate
    db.commit()
    return payload

@router.get("/audit-logs", response_model=list[AuditLogOut])
def audit_logs(admin: User = Depends(require_permission("settings:manage")), db: Session = Depends(get_db)):
    logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(200).all()
    return [AuditLogOut(id=str(l.id), timestamp=l.created_at.isoformat(), userId=str(l.user_id or ""),
            userName=l.user_name or "System", userRole=l.user_role or "", action=l.action,
            tableAffected=l.table_affected, details=l.details or {}, ipAddress=l.ip_address or "") for l in logs]

@router.get("/audit-logs/actions", response_model=list[str])
def audit_actions(admin: User = Depends(require_permission("settings:manage")), db: Session = Depends(get_db)):
    return [row[0] for row in db.query(AuditLog.action).filter(AuditLog.action.isnot(None)).distinct().order_by(AuditLog.action).all()]

@router.get("/audit-logs/users", response_model=list[str])
def audit_users(admin: User = Depends(require_permission("settings:manage")), db: Session = Depends(get_db)):
    return [row[0] for row in db.query(AuditLog.user_name).filter(AuditLog.user_name.isnot(None)).distinct().order_by(AuditLog.user_name).all()]

@router.get("/audit-logs/export")
def export_audit_logs(admin: User = Depends(require_permission("settings:manage")), db: Session = Depends(get_db)):
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["timestamp", "user", "role", "action", "table", "ip_address"])
    for log in db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(200).all():
        writer.writerow([log.created_at.isoformat(), log.user_name or "System", log.user_role or "", log.action, log.table_affected, log.ip_address or ""])
    output.seek(0)
    return StreamingResponse(iter([output.getvalue()]), media_type="text/csv", headers={"Content-Disposition": "attachment; filename=audit-logs.csv"})

@router.get("/timezones", response_model=list[dict[str, str]])
def list_timezones(admin: User = Depends(require_permission("settings:manage"))):
    return [
        {"value": "Asia/Calcutta", "label": "India Standard Time (Asia/Calcutta)"},
        {"value": "UTC", "label": "Coordinated Universal Time (UTC)"},
        {"value": "America/New_York", "label": "Eastern Time (America/New_York)"},
        {"value": "Europe/London", "label": "United Kingdom Time (Europe/London)"},
        {"value": "Asia/Singapore", "label": "Singapore Time (Asia/Singapore)"},
    ]
