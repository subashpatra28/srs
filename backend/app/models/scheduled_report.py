from sqlalchemy import Boolean, Column, Integer, String, TIMESTAMP, ForeignKey, func
from app.core.database import Base


class ScheduledReport(Base):
    __tablename__ = "scheduled_reports"
    id = Column(Integer, primary_key=True)
    created_by = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    report_type = Column(String(30), nullable=False)
    frequency = Column(String(20), nullable=False)
    format = Column(String(10), nullable=False, default="pdf")
    recipient_email = Column(String(255), nullable=False)
    enabled = Column(Boolean, nullable=False, default=True)
    next_run_at = Column(TIMESTAMP, nullable=True)
    retry_count = Column(Integer, nullable=False, default=0, server_default="0")
    last_attempt_at = Column(TIMESTAMP, nullable=True)
    last_error = Column(String(500), nullable=True)
    created_at = Column(TIMESTAMP, server_default=func.now())
