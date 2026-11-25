from pydantic import BaseModel
from typing import Optional

class LeaveBalanceOut(BaseModel):
    type: str
    total: float
    used: float
    remaining: float
    carriedForward: float = 0
    encashed: float = 0

class LeaveRequestOut(BaseModel):
    id: str
    employeeId: str
    employeeName: str
    type: str
    startDate: str
    endDate: str
    days: float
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
    duration: str = "full_day"
    halfDayDate: Optional[str] = None
    halfDayPeriod: Optional[str] = None

class LeaveRejectRequest(BaseModel):
    rejectionReason: str

class BulkLeaveApprovalRequest(BaseModel):
    leaveIds: list[int]


class LeaveTypeOut(BaseModel):
    code: str
    label: str
    color: str
    defaultAllocation: int
    isActive: bool
    carryForwardLimit: int = 0


class LeaveTypeRequest(BaseModel):
    code: str
    label: str
    color: str = "#3b82f6"
    defaultAllocation: int = 0
    isActive: bool = True
    carryForwardLimit: int = 0
