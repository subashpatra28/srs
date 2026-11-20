from pydantic import BaseModel, EmailStr, field_validator
from app.core.security import validate_password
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
    deviceEmpCode: Optional[str] = None
    managerId: Optional[str] = None
    probationEndDate: Optional[str] = None
    probationStatus: str = "Pending"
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
    deviceEmpCode: Optional[str] = None
    password: Optional[str] = None

class PasswordUpdateRequest(BaseModel):
    newPassword: str

    @field_validator("newPassword")
    @classmethod
    def password_policy(cls, value: str) -> str:
        return validate_password(value)


class ManagerAssignment(BaseModel):
    managerId: Optional[int] = None

class UserSummary(BaseModel):
    totalLeaves: int
    usedLeaves: int
    pendingLeaves: int
    totalAttendance: int
    presentDays: int
    absentDays: int
    lateDays: int
