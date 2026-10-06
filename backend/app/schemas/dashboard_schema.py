from pydantic import BaseModel
from typing import Optional, List

class DashboardUser(BaseModel):
    id: int
    name: str
    role: str
    avatar: str

class TodayAttendance(BaseModel):
    status: str
    checkInTime: Optional[str]
    checkOutTime: Optional[str]
    workingHours: Optional[str]

class MonthAttendanceSummary(BaseModel):
    present: int
    absent: int
    halfDay: int
    onLeave: int
    totalWorkingDays: int

class LeaveBalanceOut(BaseModel):
    type: str
    label: str
    used: int
    total: int
    color: str

class LeaveApplicationOut(BaseModel):
    id: str
    leaveType: str
    fromDate: str
    toDate: str
    days: int
    reason: str
    status: str
    appliedOn: str

class AttendanceRecordOut(BaseModel):
    id: str
    date: str
    day: str
    status: str
    checkIn: Optional[str]
    checkOut: Optional[str]
    workingHours: Optional[str]

class UpcomingLeaveOut(BaseModel):
    id: str
    leaveType: str
    fromDate: str
    toDate: str
    days: int

class DashboardData(BaseModel):
    user: DashboardUser
    todayAttendance: TodayAttendance
    monthSummary: MonthAttendanceSummary
    leaveBalances: List[LeaveBalanceOut]
    pendingLeaves: List[LeaveApplicationOut]
    recentAttendance: List[AttendanceRecordOut]
    upcomingLeaves: List[UpcomingLeaveOut]