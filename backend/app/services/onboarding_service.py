from datetime import date, timedelta
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.notification import Notification
from app.models.onboarding import OnboardingTask
from app.services.notification_service import create_notification


def notify_onboarding_due(db: Session, today: date | None = None) -> int:
    today = today or date.today()
    cutoff = today + timedelta(days=settings.ONBOARDING_ALERT_DAYS)
    tasks = db.query(OnboardingTask).filter(OnboardingTask.status != "Completed",
        OnboardingTask.due_date >= today, OnboardingTask.due_date <= cutoff).all()
    created = 0
    for task in tasks:
        marker = f"onboarding:{task.id}:{task.due_date.isoformat()}"
        exists = db.query(Notification).filter(Notification.user_id == task.user_id,
            Notification.type == "alert", Notification.metadata_json["marker"].as_string() == marker).first()
        if exists:
            continue
        create_notification(db, user_id=task.user_id, notification_type="alert", priority="medium",
            title="Onboarding task due", message=f"{task.title} is due on {task.due_date.isoformat()}.",
            action_url="/profile", metadata={"marker": marker, "taskId": task.id, "dueDate": task.due_date.isoformat()})
        created += 1
    db.commit()
    return created
