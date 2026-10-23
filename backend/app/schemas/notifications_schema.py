# app/schemas/notifications_schema.py
from pydantic import BaseModel
from typing import Optional, Dict, Any

class NotificationOut(BaseModel):
    id: str
    type: str
    priority: str
    title: str
    message: str
    isRead: bool
    createdAt: str
    actionUrl: Optional[str] = None
    metadata: Optional[Dict[str, Any]] = None

class NotificationSummaryOut(BaseModel):
    total: int
    unread: int
    byType: Dict[str, int]


class NotificationPreferenceOut(BaseModel):
    leaveEnabled: bool
    attendanceEnabled: bool
    systemEnabled: bool


class NotificationPreferenceRequest(BaseModel):
    leaveEnabled: bool = True
    attendanceEnabled: bool = True
    systemEnabled: bool = True
