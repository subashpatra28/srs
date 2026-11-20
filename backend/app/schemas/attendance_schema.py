from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class AttendanceRecordOut(BaseModel):
    id: str
    employeeId: str
    employeeName: Optional[str] = None
    date: str
    day: Optional[str] = None
    checkIn: Optional[str]
    checkOut: Optional[str]
    workingHours: Optional[str]
    status: str
    remarks: str

class AttendanceSummaryOut(BaseModel):
    totalDays: int
    presentDays: int
    absentDays: int
    lateDays: int
    halfDays: int
    leaveDays: int
    averageHours: str

class ChartPoint(BaseModel):
    name: str
    value: int
    color: str

class ReportDataOut(BaseModel):
    summary: AttendanceSummaryOut
    chartData: List[ChartPoint]
    records: List[AttendanceRecordOut]

class CheckEventRequest(BaseModel):
    deviceId: str
    employeeId: str
    eventType: str   # "IN" | "OUT"
    timestamp: datetime
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class AttendanceCorrectionRequest(BaseModel):
    checkIn: Optional[str] = None
    checkOut: Optional[str] = None
    status: str
    remarks: str = ""
