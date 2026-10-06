from pydantic import BaseModel
from typing import Dict, List

class AttendanceSummaryOut(BaseModel):
    totalEmployees: int
    presentToday: int
    absentToday: int
    lateToday: int
    attendanceRate: float
    onLeave: int

class DepartmentStatsOut(BaseModel):
    department: str
    totalEmployees: int
    presentToday: int
    attendanceRate: float
    totalLeaves: int
    leaveUtilization: float
    averageWorkHours: float

class LeaveReportOut(BaseModel):
    totalRequests: int
    pendingRequests: int
    approvedRequests: int
    rejectedRequests: int
    totalLeaveDays: int
    byType: Dict[str, int]