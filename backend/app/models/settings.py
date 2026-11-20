# app/models/settings.py
from sqlalchemy import Column, Integer, String, Boolean, Numeric, TIMESTAMP, func
from app.core.database import Base

class SystemSettings(Base):
    __tablename__ = "system_settings"
    id = Column(Integer, primary_key=True)
    working_hours_start = Column(String(5), default="09:00")
    working_hours_end = Column(String(5), default="18:00")
    late_mark_threshold = Column(Integer, default=15)
    half_day_threshold = Column(Integer, default=4)
    annual_leave_allocation = Column(Integer, default=15)
    sick_leave_allocation = Column(Integer, default=10)
    casual_leave_allocation = Column(Integer, default=10)
    email_notifications_enabled = Column(Boolean, default=True)
    timezone = Column(String(50), default="Asia/Kolkata")
    week_start_day = Column(String(10), default="Monday")
    overtime_enabled = Column(Boolean, default=False)
    overtime_rate = Column(Numeric(5,2), default=1.5)
    leave_approval_levels = Column(Integer, nullable=False, default=1, server_default="1")
    updated_at = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())
