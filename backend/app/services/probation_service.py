from datetime import date, timedelta

from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.notification import Notification
from app.models.user import User
from app.services.notification_service import create_notification


def notify_probation_renewals(db: Session, today: date | None = None) -> int:
    today = today or date.today()
    cutoff = today + timedelta(days=settings.PROBATION_ALERT_DAYS)
    users = db.query(User).filter(User.status == "Active", User.probation_status == "Pending",
                                  User.probation_end_date >= today, User.probation_end_date <= cutoff).all()
    created = 0
    for user in users:
        marker = f"probation:{user.id}:{user.probation_end_date.isoformat()}"
        exists = db.query(Notification).filter(Notification.user_id == user.id,
                                               Notification.type == "alert",
                                               Notification.metadata_json["marker"].as_string() == marker).first()
        if exists:
            continue
        create_notification(db, user_id=user.id, notification_type="alert", priority="high",
                            title="Probation review due", message=f"Your probation ends on {user.probation_end_date.isoformat()}. Contact HR for confirmation.",
                            action_url="/profile", metadata={"marker": marker, "probationEndDate": user.probation_end_date.isoformat()})
        created += 1
    db.commit()
    return created
