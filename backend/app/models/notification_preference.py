from sqlalchemy import Boolean, Column, ForeignKey, Integer, UniqueConstraint
from app.core.database import Base


class NotificationPreference(Base):
    __tablename__ = "notification_preferences"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    leave_enabled = Column(Boolean, default=True, nullable=False)
    attendance_enabled = Column(Boolean, default=True, nullable=False)
    system_enabled = Column(Boolean, default=True, nullable=False)
    __table_args__ = (UniqueConstraint("user_id"),)
