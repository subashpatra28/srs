import os
import importlib
import json
from urllib.parse import urlparse
from urllib.request import Request, urlopen
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from app.models.notification_preference import NotificationPreference
from app.models.notification import Notification
from app.models.email_delivery import EmailDelivery
from app.models.notification_delivery import NotificationDelivery
from app.services.email_service import get_email_provider


def _dispatch_channel(provider: str, channel: str, recipient: str, subject: str, body: str) -> None:
    """Dispatch through an opt-in application adapter configured by dotted path.

    Adapter signature: ``send(recipient, subject, body)``. Keeping the adapter
    outside the request layer avoids embedding vendor credentials or SDKs in
    the core workflow.
    """
    if provider == "webhook":
        endpoint = os.getenv(f"{channel.upper()}_PROVIDER_WEBHOOK_URL", "").strip()
        parsed = urlparse(endpoint)
        if parsed.scheme != "https" or not parsed.netloc:
            raise RuntimeError(f"{channel.upper()}_PROVIDER_WEBHOOK_URL must be an HTTPS URL")
        payload = json.dumps({"channel": channel, "recipient": recipient, "subject": subject, "body": body}).encode()
        headers = {"Content-Type": "application/json"}
        secret = os.getenv(f"{channel.upper()}_PROVIDER_WEBHOOK_SECRET", "").strip()
        if secret:
            headers["X-SRS-Webhook-Secret"] = secret
        request = Request(endpoint, data=payload, headers=headers, method="POST")
        with urlopen(request, timeout=5) as response:
            if response.status >= 300:
                raise RuntimeError(f"Notification webhook returned HTTP {response.status}")
        return
    handler_path = os.getenv(f"{channel.upper()}_PROVIDER_HANDLER", "").strip()
    if not handler_path:
        raise RuntimeError(f"No handler configured for {provider} provider")
    module_name, separator, function_name = handler_path.rpartition(":")
    if not separator:
        raise RuntimeError("Provider handler must use module:function format")
    handler = getattr(importlib.import_module(module_name), function_name, None)
    if not callable(handler):
        raise RuntimeError("Configured provider handler is not callable")
    handler(recipient, subject, body)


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


def send_notification_channel(db: Session, user, notification_type: str, channel: str, subject: str, body: str) -> NotificationDelivery | None:
    """Record SMS/push delivery and dispatch through an optional provider hook.

    Providers are deliberately opt-in: without one configured, delivery is
    marked failed with an actionable reason instead of being silently lost.
    """
    if channel not in ("sms", "push") or not notification_enabled(db, user.id, notification_type):
        return None
    recipient = user.phone if channel == "sms" else str(user.id)
    provider_name = os.getenv(f"{channel.upper()}_PROVIDER", "logging").lower()
    delivery = NotificationDelivery(user_id=user.id, channel=channel, recipient=recipient or "",
                                    subject=subject, message=body, provider=provider_name, status="pending")
    db.add(delivery)
    if provider_name == "logging":
        delivery.status = "failed"
        delivery.error = f"No {channel} provider configured"
    else:
        try:
            _dispatch_channel(provider_name, channel, recipient or "", subject, body)
            delivery.status = "sent"
        except Exception as exc:
            delivery.status = "failed"
            delivery.error = str(exc)[:2000]
    db.commit()
    return delivery


def retry_failed_deliveries(db: Session, *, max_attempts: int = 3, now: datetime | None = None) -> int:
    """Requeue failed channel deliveries when a real provider is configured."""
    current = now or datetime.utcnow()
    rows = db.query(NotificationDelivery).filter(NotificationDelivery.status == "failed").all()
    retried = 0
    for delivery in rows:
        if delivery.attempt_count >= max_attempts or delivery.provider == "logging":
            continue
        delivery.attempt_count += 1
        delivery.status = "queued"
        delivery.next_attempt_at = current + timedelta(minutes=2 ** (delivery.attempt_count - 1))
        delivery.error = None
        retried += 1
    db.commit()
    return retried
