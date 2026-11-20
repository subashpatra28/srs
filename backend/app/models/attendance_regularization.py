from sqlalchemy import Column, Date, Integer, String, TIMESTAMP, ForeignKey, Text, func
from app.core.database import Base


class AttendanceRegularization(Base):
    __tablename__ = "attendance_regularizations"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    attendance_id = Column(Integer, ForeignKey("attendance.id", ondelete="SET NULL"), nullable=True)
    attendance_date = Column(Date, nullable=False)
    requested_check_in = Column(String(5), nullable=True)
    requested_check_out = Column(String(5), nullable=True)
    reason = Column(Text, nullable=False)
    status = Column(String(20), nullable=False, default="Pending", server_default="Pending")
    reviewer_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    review_note = Column(Text, nullable=True)
    created_at = Column(TIMESTAMP, server_default=func.now(), nullable=False)
    reviewed_at = Column(TIMESTAMP, nullable=True)
