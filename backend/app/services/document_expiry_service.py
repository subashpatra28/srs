from datetime import UTC, date, datetime, timedelta
from sqlalchemy.orm import Session

from app.models.notification import Notification
from app.models.user_document import UserDocument


def notify_expiring_documents(db: Session, days_ahead: int = 30, today: date | None = None) -> int:
    current = today or datetime.now(UTC).date()
    until = current + timedelta(days=days_ahead)
    documents = db.query(UserDocument).filter(
        UserDocument.expires_at.isnot(None),
        UserDocument.expires_at >= current,
        UserDocument.expires_at <= until,
    ).all()
    created = 0
    for document in documents:
        marker = {"documentId": str(document.id), "expiryDate": document.expires_at.isoformat()}
        duplicate = db.query(Notification).filter(
            Notification.user_id == document.user_id,
            Notification.type == "system",
            Notification.metadata_json == marker,
        ).first()
        if duplicate:
            continue
        db.add(Notification(user_id=document.user_id, type="system", priority="medium",
                            title="Document expiry reminder",
                            message=f"{document.original_name} expires on {document.expires_at.isoformat()}.",
                            action_url="/profile", metadata_json=marker))
        created += 1
    db.commit()
    return created
