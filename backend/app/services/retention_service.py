from datetime import UTC, datetime, timedelta
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.attendance import Attendance
from app.models.audit import AuditLog
from app.models.email_delivery import EmailDelivery
from app.models.leave import LeaveApplication
from app.models.notification import Notification


def _cutoff(days: int, now: datetime) -> datetime:
    return (now - timedelta(days=days)).replace(tzinfo=None)


def retention_counts(db: Session, now: datetime | None = None) -> dict[str, int]:
    current = now or datetime.now(UTC)
    return {
        "attendance": db.query(Attendance).filter(Attendance.created_at < _cutoff(settings.ATTENDANCE_RETENTION_DAYS, current)).count(),
        "leave": db.query(LeaveApplication).filter(LeaveApplication.applied_date < _cutoff(settings.LEAVE_RETENTION_DAYS, current)).count(),
        "audit": db.query(AuditLog).filter(AuditLog.created_at < _cutoff(settings.AUDIT_RETENTION_DAYS, current)).count(),
        "notifications": db.query(Notification).filter(Notification.created_at < _cutoff(settings.NOTIFICATION_RETENTION_DAYS, current)).count(),
        "email_deliveries": db.query(EmailDelivery).filter(EmailDelivery.created_at < _cutoff(settings.EMAIL_DELIVERY_RETENTION_DAYS, current)).count(),
    }


def purge_retained_records(db: Session, apply: bool = False, now: datetime | None = None) -> dict[str, int]:
    counts = retention_counts(db, now)
    if not apply:
        return counts
    current = now or datetime.now(UTC)
    models = {
        "attendance": (Attendance, Attendance.created_at, settings.ATTENDANCE_RETENTION_DAYS),
        "leave": (LeaveApplication, LeaveApplication.applied_date, settings.LEAVE_RETENTION_DAYS),
        "audit": (AuditLog, AuditLog.created_at, settings.AUDIT_RETENTION_DAYS),
        "notifications": (Notification, Notification.created_at, settings.NOTIFICATION_RETENTION_DAYS),
        "email_deliveries": (EmailDelivery, EmailDelivery.created_at, settings.EMAIL_DELIVERY_RETENTION_DAYS),
    }
    for key, (model, column, days) in models.items():
        db.query(model).filter(column < _cutoff(days, current)).delete(synchronize_session=False)
    db.commit()
    return counts
