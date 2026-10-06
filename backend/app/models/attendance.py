from sqlalchemy import Column, Integer, String, Date, TIMESTAMP, Text, ForeignKey, func, UniqueConstraint
from app.core.database import Base

class Attendance(Base):
    __tablename__ = "attendance"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    date = Column(Date, nullable=False)
    check_in = Column(TIMESTAMP)
    check_out = Column(TIMESTAMP)
    working_hours = Column(String(10))
    status = Column(String(20), nullable=False)
    remarks = Column(Text, default="")
    device_id = Column(String(50))
    created_at = Column(TIMESTAMP, server_default=func.now())
    __table_args__ = (UniqueConstraint("user_id", "date"),)