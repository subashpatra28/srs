from datetime import datetime
from pydantic import BaseModel, ConfigDict, EmailStr


class ScheduledReportRequest(BaseModel):
    reportType: str
    frequency: str
    format: str = "pdf"
    recipientEmail: EmailStr
    enabled: bool = True
    nextRunAt: datetime | None = None


class ScheduledReportOut(ScheduledReportRequest):
    id: int
    createdAt: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
