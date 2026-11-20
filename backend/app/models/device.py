from sqlalchemy import Column, Integer, String, TIMESTAMP, Float, func
from sqlalchemy.dialects.postgresql import JSONB
from app.core.database import Base

class Device(Base):
    __tablename__ = "devices"
    id = Column(Integer, primary_key=True)
    device_id = Column(String(50), unique=True, nullable=False)
    device_name = Column(String(100), nullable=False)
    type = Column(String(30), nullable=False)
    location = Column(String(150))
    status = Column(String(20), default="Active")
    api_key = Column(String(255))
    api_key_hash = Column(String(128), nullable=True)
    ip_address = Column(String(50))
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    geofence_radius_meters = Column(Integer, nullable=True)
    firmware_version = Column(String(30))
    last_sync = Column(TIMESTAMP)
    created_at = Column(TIMESTAMP, server_default=func.now())


class DeviceLog(Base):
    __tablename__ = "device_logs"
    id = Column(Integer, primary_key=True)
    device_id = Column(String(50), nullable=False)
    employee_id = Column(String(50), nullable=False)
    employee_name = Column(String(100))
    timestamp = Column(TIMESTAMP, nullable=False)
    type = Column(String(20), nullable=False)
    status = Column(String(20), nullable=False)
    raw_payload = Column(JSONB)
