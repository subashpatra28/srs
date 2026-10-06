from pydantic import BaseModel
from typing import Optional

class DeviceOut(BaseModel):
    id: str
    deviceId: str
    deviceName: str
    type: str
    location: str
    status: str
    apiKey: str
    lastSync: Optional[str]
    createdAt: str
    firmwareVersion: Optional[str] = None
    ip: Optional[str] = None

class DeviceFormData(BaseModel):
    deviceId: str
    deviceName: str
    type: str
    location: str
    generateApiKey: bool = True
    ipAddress: Optional[str] = None

class DeviceSummaryOut(BaseModel):
    totalDevices: int
    activeDevices: int
    offlineDevices: int
    totalAttendanceToday: int

class DeviceLogOut(BaseModel):
    id: str
    deviceId: str
    employeeId: str
    employeeName: str
    timestamp: str
    type: str
    status: str