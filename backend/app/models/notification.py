from sqlalchemy import Column, Integer, String, Boolean, TIMESTAMP, Text, ForeignKey, func
from sqlalchemy.dialects.postgresql import JSONB
from app.core.database import Base

class Notification(Base):
    __tablename__ = "notifications"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    type = Column(String(20), nullable=False)
    priority = Column(String(20), default="medium")
    title = Column(String(150), nullable=False)
    message = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False)
    action_url = Column(String(255))
    metadata_json = Column("metadata", JSONB)
    created_at = Column(TIMESTAMP, server_default=func.now())