# app/api/endpoints/notifications.py
import json
import time
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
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


@router.get("/stream")
def stream_notifications(duration: int = Query(30, ge=0, le=60), user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Short-lived authenticated SSE stream; clients reconnect and retain polling fallback."""
    def events():
        last_id = db.query(Notification.id).filter(Notification.user_id == user.id).order_by(Notification.id.desc()).first()
        cursor = last_id[0] if last_id else 0
        started = time.monotonic()
        yield ": connected\n\n"
        while time.monotonic() - started < duration:
            rows = db.query(Notification).filter(Notification.user_id == user.id, Notification.id > cursor).order_by(Notification.id).all()
            for item in rows:
                cursor = item.id
                yield f"id: {item.id}\ndata: {json.dumps(to_out(item).model_dump(mode='json'))}\n\n"
            time.sleep(1)
    return StreamingResponse(events(), media_type="text/event-stream", headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})

@router.get("", response_model=list[NotificationOut])
def list_notifications(type: str = None, status: str = None,
                        limit: int = Query(100, ge=1, le=500), offset: int = Query(0, ge=0),
                        user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    q = db.query(Notification).filter(Notification.user_id == user.id)
    if type and type != "All": q = q.filter(Notification.type == type)
    if status == "Read": q = q.filter(Notification.is_read == True)
    if status == "Unread": q = q.filter(Notification.is_read == False)
    return [to_out(n) for n in q.order_by(Notification.created_at.desc()).offset(offset).limit(limit).all()]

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
