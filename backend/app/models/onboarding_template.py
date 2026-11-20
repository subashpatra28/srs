from sqlalchemy import Column, Integer, JSON, String, TIMESTAMP, func
from app.core.database import Base


class OnboardingTemplate(Base):
    __tablename__ = "onboarding_templates"
    id = Column(Integer, primary_key=True)
    name = Column(String(120), unique=True, nullable=False)
    tasks_json = Column(JSON, nullable=False, default=list)
    is_active = Column(Integer, nullable=False, default=1, server_default="1")
    created_at = Column(TIMESTAMP, server_default=func.now(), nullable=False)
