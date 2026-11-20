# app/schemas/settings_schema.py
from pydantic import BaseModel, Field, model_validator
from typing import Optional, Dict, Any

class SystemSettingsOut(BaseModel):
    workingHoursStart: str = Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    workingHoursEnd: str = Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    lateMarkThreshold: int = Field(ge=0, le=1440)
    halfDayThreshold: int = Field(gt=0, le=24)
    annualLeaveAllocation: int = Field(ge=0, le=366)
    sickLeaveAllocation: int = Field(ge=0, le=366)
    casualLeaveAllocation: int = Field(ge=0, le=366)
    emailNotificationsEnabled: bool
    timezone: str
    weekStartDay: str
    overtimeEnabled: bool
    overtimeRate: float = Field(gt=0, le=10)
    leaveApprovalLevels: int = Field(default=1, ge=1, le=2)

    @model_validator(mode="after")
    def validate_working_hours(self):
        if self.workingHoursStart >= self.workingHoursEnd:
            raise ValueError("workingHoursEnd must be after workingHoursStart")
        return self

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
