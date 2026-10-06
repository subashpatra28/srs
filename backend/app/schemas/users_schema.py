from pydantic import BaseModel, EmailStr
from typing import Optional

class UserOut(BaseModel):
    id: str
    employeeId: str
    email: str
    firstName: str
    lastName: str
    department: Optional[str]
    role: str
    status: str
    phone: Optional[str]
    createdAt: str
    lastLogin: Optional[str] = None

class UserFormData(BaseModel):
    employeeId: str
    email: EmailStr
    firstName: str
    lastName: str
    department: str
    role: str
    phone: str
    password: Optional[str] = None

class UserSummary(BaseModel):
    totalLeaves: int
    usedLeaves: int
    pendingLeaves: int
    totalAttendance: int
    presentDays: int
    absentDays: int
    lateDays: int