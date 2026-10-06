# app/schemas/settings_schema.py
from pydantic import BaseModel
from typing import Optional, Dict, Any

class SystemSettingsOut(BaseModel):
    workingHoursStart: str
    workingHoursEnd: str
    lateMarkThreshold: int
    halfDayThreshold: int
    annualLeaveAllocation: int
    sickLeaveAllocation: int
    casualLeaveAllocation: int
    emailNotificationsEnabled: bool
    timezone: str
    weekStartDay: str
    overtimeEnabled: bool
    overtimeRate: float

class AuditLogOut(BaseModel):
    id: str
    timestamp: str
    userId: str
    userName: str
    userRole: str
    action: str
    tableAffected: Optional[str] = None
    details: Dict[str, Any]
    ipAddress: str