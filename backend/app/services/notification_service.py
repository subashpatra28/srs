import os
from sqlalchemy.orm import Session
from app.models.notification_preference import NotificationPreference
from app.models.notification import Notification
from app.models.email_delivery import EmailDelivery
from app.services.email_service import get_email_provider


def notification_enabled(db: Session, user_id: int, notification_type: str) -> bool:
    """Return whether a user accepts a notification category.

    Missing preference rows intentionally default to enabled for backwards
    compatibility with existing users.
    """
    preferences = db.query(NotificationPreference).filter(
        NotificationPreference.user_id == user_id
    ).first()
    if not preferences:
        return True
    if notification_type in ("leave", "approval"):
        return preferences.leave_enabled
    if notification_type == "attendance":
        return preferences.attendance_enabled
    return preferences.system_enabled


def create_notification(
    db: Session,
    *,
    user_id: int,
    notification_type: str,
    priority: str,
    title: str,
    message: str,
    action_url: str | None = None,
    metadata: dict | None = None,
) -> Notification | None:
    """Queue an in-app notification when the recipient has enabled its category."""
    if not notification_enabled(db, user_id, notification_type):
        return None
    item = Notification(
        user_id=user_id,
        type=notification_type,
        priority=priority,
        title=title,
        message=message,
        is_read=False,
        action_url=action_url,
        metadata_json=metadata,
    )
    db.add(item)
    return item


def send_notification_email(db: Session, user, notification_type: str, subject: str, body: str) -> None:
    """Send a workflow email only when the user has enabled its category."""
    if not notification_enabled(db, user.id, notification_type):
        return
    if os.getenv("EMAIL_NOTIFICATIONS_ENABLED", "false").lower() != "true":
        return
    provider_name = os.getenv("EMAIL_PROVIDER", "logging").lower()
    delivery = EmailDelivery(user_id=user.id, recipient=user.email, category=notification_type,
                             provider=provider_name, status="pending")
    db.add(delivery)
    try:
        get_email_provider().send_notification(user.email, subject, body)
        delivery.status = "sent"
    except Exception as exc:
        delivery.status = "failed"
        delivery.error = str(exc)[:2000]
    db.commit()
