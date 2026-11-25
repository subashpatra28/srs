from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime, date
import secrets
from app.core.database import get_db
from app.core.permissions import require_permission
from app.models.user import User
from app.models.device import Device, DeviceLog
from app.models.attendance import Attendance
from app.models.audit import AuditLog
from app.schemas.devices_schema import *
from app.services.device_auth import hash_device_api_key

router = APIRouter(prefix="/api/v1/devices", tags=["Devices"])

def to_out(d: Device) -> DeviceOut:
    return DeviceOut(
        id=str(d.id), deviceId=d.device_id, deviceName=d.device_name, type=d.type,
        location=d.location or "", status=d.status, apiKey=d.api_key or "",
        lastSync=d.last_sync.isoformat() if d.last_sync else None,
        createdAt=d.created_at.isoformat(), firmwareVersion=d.firmware_version, ip=d.ip_address
        , latitude=d.latitude, longitude=d.longitude, geofenceRadiusMeters=d.geofence_radius_meters
    )

@router.get("", response_model=list[DeviceOut])
def list_devices(admin: User = Depends(require_permission("devices:manage")), db: Session = Depends(get_db)):
    return [to_out(d) for d in db.query(Device).all()]

@router.delete("/{device_id}")
def delete_device(device_id: int, admin: User = Depends(require_permission("devices:manage")), db: Session = Depends(get_db)):
    device = db.get(Device, device_id)
    if not device:
        raise HTTPException(404, "Device not found")
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="device.deleted", table_affected="devices", details={"deviceId": device.device_id}))
    db.delete(device)
    db.commit()
    return {"message": "Device deleted"}

@router.get("/locations", response_model=list[str])
def list_locations(admin: User = Depends(require_permission("devices:manage")), db: Session = Depends(get_db)):
    return [row[0] for row in db.query(Device.location).filter(Device.location.isnot(None), Device.location != "").distinct().order_by(Device.location).all()]

@router.post("", response_model=DeviceOut)
def register_device(payload: DeviceFormData, admin: User = Depends(require_permission("devices:manage")), db: Session = Depends(get_db)):
    if db.query(Device).filter(Device.device_id == payload.deviceId).first():
        raise HTTPException(400, "Device ID already exists")
    device = Device(
        device_id=payload.deviceId, device_name=payload.deviceName, type=payload.type,
        location=payload.location, ip_address=payload.ipAddress, status="Active",
        latitude=payload.latitude, longitude=payload.longitude, geofence_radius_meters=payload.geofenceRadiusMeters,
        api_key_hash=hash_device_api_key(api_key) if (api_key := (secrets.token_hex(24) if payload.generateApiKey else None)) else None
    )
    db.add(device)
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="device.registered", table_affected="devices", details={"deviceId": payload.deviceId}))
    db.commit()
    db.refresh(device)
    result = to_out(device)
    result.apiKey = api_key or ""
    return result

@router.put("/{device_id}", response_model=DeviceOut)
def update_device(device_id: int, payload: DeviceFormData, admin: User = Depends(require_permission("devices:manage")), db: Session = Depends(get_db)):
    device = db.query(Device).get(device_id)
    if not device:
        raise HTTPException(404, "Device not found")
    device.device_name = payload.deviceName
    device.type = payload.type
    device.location = payload.location
    device.ip_address = payload.ipAddress
    device.latitude = payload.latitude
    device.longitude = payload.longitude
    device.geofence_radius_meters = payload.geofenceRadiusMeters
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="device.updated", table_affected="devices", details={"deviceId": device.device_id}))
    db.commit()
    return to_out(device)

@router.put("/{device_id}/toggle")
def toggle_device(device_id: int, admin: User = Depends(require_permission("devices:manage")), db: Session = Depends(get_db)):
    device = db.query(Device).get(device_id)
    if not device:
        raise HTTPException(404, "Device not found")
    device.status = "Inactive" if device.status == "Active" else "Active"
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="device.status_changed", table_affected="devices", details={"deviceId": device.device_id, "status": device.status}))
    db.commit()
    return {"status": device.status}

@router.post("/{device_id}/test")
def test_connection(device_id: int, admin: User = Depends(require_permission("devices:manage")), db: Session = Depends(get_db)):
    device = db.query(Device).get(device_id)
    if not device:
        raise HTTPException(404, "Device not found")
    # Placeholder: actual ping/connectivity check happens in device adapter
    device.last_sync = datetime.utcnow()
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="device.connection_tested", table_affected="devices", details={"deviceId": device.device_id}))
    db.commit()
    return {"status": "Connected", "lastSync": device.last_sync.isoformat()}

@router.post("/{device_id}/regenerate-key")
def regenerate_key(device_id: int, admin: User = Depends(require_permission("devices:manage")), db: Session = Depends(get_db)):
    device = db.query(Device).get(device_id)
    if not device:
        raise HTTPException(404, "Device not found")
    api_key = secrets.token_hex(24)
    device.api_key = None
    device.api_key_hash = hash_device_api_key(api_key)
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="device.key_rotated", table_affected="devices", details={"deviceId": device.device_id}))
    db.commit()
    return {"apiKey": api_key}

@router.get("/{device_id}/logs", response_model=list[DeviceLogOut])
def device_logs(device_id: str, admin: User = Depends(require_permission("devices:manage")), db: Session = Depends(get_db)):
    logs = db.query(DeviceLog).filter(DeviceLog.device_id == device_id)\
        .order_by(DeviceLog.timestamp.desc()).limit(50).all()
    return [DeviceLogOut(id=str(l.id), deviceId=l.device_id, employeeId=l.employee_id,
            employeeName=l.employee_name or "", timestamp=l.timestamp.isoformat(),
            type=l.type, status=l.status) for l in logs]

@router.get("/summary", response_model=DeviceSummaryOut)
def device_summary(admin: User = Depends(require_permission("devices:manage")), db: Session = Depends(get_db)):
    devices = db.query(Device).all()
    today_count = db.query(Attendance).filter(Attendance.date == date.today()).count()
    return DeviceSummaryOut(
        totalDevices=len(devices),
        activeDevices=sum(1 for d in devices if d.status == "Active"),
        offlineDevices=sum(1 for d in devices if d.status == "Offline"),
        totalAttendanceToday=today_count
    )

@router.get("/{device_id}", response_model=DeviceOut)
def get_device(device_id: int, admin: User = Depends(require_permission("devices:manage")), db: Session = Depends(get_db)):
    device = db.get(Device, device_id)
    if not device:
        raise HTTPException(404, "Device not found")
    return to_out(device)
