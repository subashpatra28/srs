# app/api/endpoints/notifications.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.models.notification import Notification
from app.models.notification_preference import NotificationPreference
from app.schemas.notifications_schema import NotificationOut, NotificationSummaryOut, NotificationPreferenceOut, NotificationPreferenceRequest

router = APIRouter(prefix="/api/v1/notifications", tags=["Notifications"])


def preferences_out(item: NotificationPreference) -> NotificationPreferenceOut:
    return NotificationPreferenceOut(
        leaveEnabled=item.leave_enabled,
        attendanceEnabled=item.attendance_enabled,
        systemEnabled=item.system_enabled,
    )


@router.get("/preferences", response_model=NotificationPreferenceOut)
def get_preferences(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    item = db.query(NotificationPreference).filter(NotificationPreference.user_id == user.id).first()
    if not item:
        item = NotificationPreference(user_id=user.id)
        db.add(item)
        db.commit()
        db.refresh(item)
    return preferences_out(item)


@router.put("/preferences", response_model=NotificationPreferenceOut)
def update_preferences(payload: NotificationPreferenceRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    item = db.query(NotificationPreference).filter(NotificationPreference.user_id == user.id).first()
    if not item:
        item = NotificationPreference(user_id=user.id)
        db.add(item)
    item.leave_enabled = payload.leaveEnabled
    item.attendance_enabled = payload.attendanceEnabled
    item.system_enabled = payload.systemEnabled
    db.commit()
    db.refresh(item)
    return preferences_out(item)

def to_out(n: Notification) -> NotificationOut:
    return NotificationOut(id=str(n.id), type=n.type, priority=n.priority, title=n.title,
        message=n.message, isRead=n.is_read, createdAt=n.created_at.isoformat(),
        actionUrl=n.action_url, metadata=n.metadata_json)

@router.get("", response_model=list[NotificationOut])
def list_notifications(type: str = None, status: str = None,
                        user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    q = db.query(Notification).filter(Notification.user_id == user.id)
    if type and type != "All": q = q.filter(Notification.type == type)
    if status == "Read": q = q.filter(Notification.is_read == True)
    if status == "Unread": q = q.filter(Notification.is_read == False)
    return [to_out(n) for n in q.order_by(Notification.created_at.desc()).all()]

@router.get("/summary", response_model=NotificationSummaryOut)
def summary(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    all_n = db.query(Notification).filter(Notification.user_id == user.id).all()
    by_type = {"leave":0,"attendance":0,"system":0,"approval":0,"alert":0}
    for n in all_n: by_type[n.type] += 1
    return NotificationSummaryOut(total=len(all_n), unread=sum(1 for n in all_n if not n.is_read), byType=by_type)

@router.put("/{notif_id}/read")
def mark_read(notif_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    n = db.query(Notification).filter(Notification.id == notif_id, Notification.user_id == user.id).first()
    if not n: raise HTTPException(404, "Notification not found")
    n.is_read = True
    db.commit()
    return {"message": "updated"}

@router.put("/read-all")
def mark_all_read(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(Notification).filter(Notification.user_id == user.id, Notification.is_read == False)\
        .update({"is_read": True})
    db.commit()
    return {"message": "all marked read"}

@router.delete("/{notif_id}")
def delete_notification(notif_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    n = db.query(Notification).filter(Notification.id == notif_id, Notification.user_id == user.id).first()
    if n:
        db.delete(n)
        db.commit()
    return {"message": "deleted"}
