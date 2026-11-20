from datetime import date
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.permissions import require_permission
from app.models.announcement import Announcement
from app.models.user import User
from app.models.audit import AuditLog

router = APIRouter(prefix="/api/v1/announcements", tags=["Announcements"])


def _visible(item: Announcement, user: User, today: date) -> bool:
    return (item.is_active and item.publish_date <= today and
            (item.expires_at is None or item.expires_at >= today) and
            (item.audience == "All" or item.audience == user.role))


@router.get("")
def list_announcements(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return [{"id": item.id, "title": item.title, "body": item.body, "audience": item.audience,
             "publishDate": item.publish_date.isoformat(), "expiresAt": item.expires_at.isoformat() if item.expires_at else None}
            for item in db.query(Announcement).order_by(Announcement.publish_date.desc()).all()
            if _visible(item, user, date.today())]


@router.post("")
def create_announcement(payload: dict, admin: User = Depends(require_permission("settings:manage")), db: Session = Depends(get_db)):
    title = str(payload.get("title", "")).strip()
    body = str(payload.get("body", "")).strip()
    audience = str(payload.get("audience", "All"))
    if not title or not body or audience not in {"All", "Admin", "Manager", "Employee"}:
        raise HTTPException(422, "title, body, and valid audience are required")
    try:
        publish_date = date.fromisoformat(payload.get("publishDate", date.today().isoformat()))
        expires_at = date.fromisoformat(payload["expiresAt"]) if payload.get("expiresAt") else None
    except ValueError as exc:
        raise HTTPException(422, "publishDate and expiresAt must use YYYY-MM-DD format") from exc
    item = Announcement(title=title, body=body, audience=audience, publish_date=publish_date,
                        expires_at=expires_at, created_by=admin.id)
    db.add(item); db.flush()
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="announcement.created", table_affected="announcements", details={"announcementId": item.id, "audience": item.audience}))
    db.commit(); db.refresh(item)
    return {"id": item.id, "title": item.title, "body": item.body, "audience": item.audience,
            "publishDate": item.publish_date.isoformat(), "expiresAt": item.expires_at.isoformat() if item.expires_at else None}


@router.delete("/{announcement_id}")
def delete_announcement(announcement_id: int, admin: User = Depends(require_permission("settings:manage")), db: Session = Depends(get_db)):
    item = db.get(Announcement, announcement_id)
    if not item:
        raise HTTPException(404, "Announcement not found")
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="announcement.deleted", table_affected="announcements", details={"announcementId": item.id, "audience": item.audience}))
    db.delete(item); db.commit()
    return {"message": "Announcement deleted"}
