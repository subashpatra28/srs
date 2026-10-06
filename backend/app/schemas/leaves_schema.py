from pydantic import BaseModel
from typing import Optional

class LeaveBalanceOut(BaseModel):
    type: str
    total: int
    used: int
    remaining: int

class LeaveRequestOut(BaseModel):
    id: str
    employeeId: str
    employeeName: str
    type: str
    startDate: str
    endDate: str
    days: int
    reason: str
    status: str
    appliedDate: str
    approverName: Optional[str] = None
    rejectionReason: Optional[str] = None
    approvedDate: Optional[str] = None

class LeaveApplyRequest(BaseModel):
    type: str
    startDate: str
    endDate: str
    reason: str

class LeaveRejectRequest(BaseModel):
    rejectionReason: str