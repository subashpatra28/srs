from sqlalchemy import Boolean, Column, Integer, String, TIMESTAMP, ForeignKey, UniqueConstraint, func
from app.core.database import Base


class UserConsent(Base):
    __tablename__ = "user_consents"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    consent_type = Column(String(80), nullable=False)
    policy_version = Column(String(30), nullable=False)
    granted = Column(Boolean, nullable=False, default=False)
    granted_at = Column(TIMESTAMP, nullable=True)
    updated_at = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())
    __table_args__ = (UniqueConstraint("user_id", "consent_type", name="uq_user_consent_type"),)
