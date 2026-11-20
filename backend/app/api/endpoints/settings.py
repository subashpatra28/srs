# app/api/endpoints/settings.py
from fastapi import APIRouter, Depends, Request, Query, HTTPException
from fastapi.responses import StreamingResponse
import csv
import io
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.permissions import require_permission
from app.models.user import User
from app.models.settings import SystemSettings
from app.models.audit import AuditLog
from app.models.holiday import Holiday
from app.models.notification_delivery import NotificationDelivery
from datetime import date
from app.schemas.settings_schema import SystemSettingsOut, AuditLogOut
from app.schemas.residency_schema import DataResidencyOut
from app.core.config import settings as app_settings

router = APIRouter(prefix="/api/v1/settings", tags=["Settings"])


@router.get("/data-residency", response_model=DataResidencyOut)
def data_residency(admin: User = Depends(require_permission("settings:manage"))):
    region = app_settings.DATA_RESIDENCY_REGION.strip()
    return DataResidencyOut(region=region, configured=region.lower() != "unspecified",
                            enforcement="deployment infrastructure and database placement",
                            policyStatus=app_settings.DATA_RESIDENCY_POLICY_STATUS.lower())


@router.get("/notification-deliveries")
def notification_deliveries(channel: str | None = None, status: str | None = None,
                            limit: int = Query(100, ge=1, le=500), offset: int = Query(0, ge=0),
                            admin: User = Depends(require_permission("settings:manage")), db: Session = Depends(get_db)):
    query = db.query(NotificationDelivery).order_by(NotificationDelivery.created_at.desc())
    if channel:
        query = query.filter(NotificationDelivery.channel == channel)
    if status:
        query = query.filter(NotificationDelivery.status == status)
    rows = query.offset(offset).limit(limit).all()
    return [{"id": row.id, "userId": row.user_id, "channel": row.channel, "recipient": row.recipient,
             "provider": row.provider, "status": row.status, "error": row.error,
             "attemptCount": row.attempt_count, "nextAttemptAt": row.next_attempt_at.isoformat() if row.next_attempt_at else None,
             "createdAt": row.created_at.isoformat() if row.created_at else None} for row in rows]

@router.get("/holidays")
def list_holidays(admin: User = Depends(require_permission("settings:manage")), db: Session = Depends(get_db)):
    return [{"id": item.id, "date": item.holiday_date.isoformat(), "name": item.name}
            for item in db.query(Holiday).order_by(Holiday.holiday_date).all()]

@router.post("/holidays")
def create_holiday(payload: dict, admin: User = Depends(require_permission("settings:manage")), db: Session = Depends(get_db)):
    try:
        holiday_date = date.fromisoformat(payload.get("date", ""))
    except (TypeError, ValueError) as exc:
        raise HTTPException(422, "date must use YYYY-MM-DD format") from exc
    name = str(payload.get("name", "")).strip()
    if not name:
        raise HTTPException(422, "name is required")
    if db.query(Holiday).filter(Holiday.holiday_date == holiday_date).first():
        raise HTTPException(409, "Holiday already exists")
    item = Holiday(holiday_date=holiday_date, name=name)
    db.add(item)
    db.flush()
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="holiday.created", table_affected="holidays", details={"holidayId": item.id, "date": item.holiday_date.isoformat(), "name": item.name}))
    db.commit(); db.refresh(item)
    return {"id": item.id, "date": item.holiday_date.isoformat(), "name": item.name}

@router.delete("/holidays/{holiday_id}")
def delete_holiday(holiday_id: int, admin: User = Depends(require_permission("settings:manage")), db: Session = Depends(get_db)):
    item = db.get(Holiday, holiday_id)
    if not item:
        raise HTTPException(404, "Holiday not found")
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="holiday.deleted", table_affected="holidays", details={"holidayId": item.id, "date": item.holiday_date.isoformat(), "name": item.name}))
    db.delete(item); db.commit()
    return {"message": "Holiday deleted"}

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
        overtimeRate=float(s.overtime_rate), leaveApprovalLevels=s.leave_approval_levels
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
    s.leave_approval_levels = max(1, min(2, payload.leaveApprovalLevels))
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="system_settings.updated", table_affected="system_settings",
                    details={"overtimeEnabled": s.overtime_enabled, "overtimeRate": float(s.overtime_rate), "leaveApprovalLevels": s.leave_approval_levels}))
    db.commit()
    return payload

@router.get("/audit-logs", response_model=list[AuditLogOut])
def audit_logs(limit: int = Query(100, ge=1, le=500), offset: int = Query(0, ge=0), admin: User = Depends(require_permission("settings:manage")), db: Session = Depends(get_db)):
    logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).offset(offset).limit(limit).all()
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
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="audit.exported", table_affected="audit_logs", details={"format": "csv"}))
    db.commit()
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
