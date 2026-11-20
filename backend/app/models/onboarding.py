from sqlalchemy import Column, Date, Integer, String, TIMESTAMP, ForeignKey, Text, func
from app.core.database import Base


class OnboardingTask(Base):
    __tablename__ = "onboarding_tasks"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    category = Column(String(50), nullable=False, default="General", server_default="General")
    status = Column(String(20), nullable=False, default="Pending", server_default="Pending")
    due_date = Column(Date, nullable=True)
    notes = Column(Text, nullable=True)
    completed_at = Column(TIMESTAMP, nullable=True)
    created_at = Column(TIMESTAMP, server_default=func.now(), nullable=False)
