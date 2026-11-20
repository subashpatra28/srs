from sqlalchemy import Column, ForeignKey, Integer, JSON, String, TIMESTAMP, func
from app.core.database import Base


class OnboardingTemplateVersion(Base):
    __tablename__ = "onboarding_template_versions"
    id = Column(Integer, primary_key=True)
    template_id = Column(Integer, ForeignKey("onboarding_templates.id", ondelete="CASCADE"), nullable=False, index=True)
    version = Column(Integer, nullable=False)
    name = Column(String(120), nullable=False)
    tasks_json = Column(JSON, nullable=False)
    created_at = Column(TIMESTAMP, server_default=func.now(), nullable=False)
