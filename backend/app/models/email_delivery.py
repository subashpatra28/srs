from sqlalchemy import Column, Integer, String, TIMESTAMP, Text, ForeignKey, func
from app.core.database import Base


class EmailDelivery(Base):
    __tablename__ = "email_deliveries"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    recipient = Column(String(255), nullable=False)
    category = Column(String(30), nullable=False)
    provider = Column(String(30), nullable=False)
    status = Column(String(20), nullable=False)
    error = Column(Text, nullable=True)
    created_at = Column(TIMESTAMP, server_default=func.now())
