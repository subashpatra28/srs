from sqlalchemy import Column, Date, Integer, TIMESTAMP, ForeignKey, UniqueConstraint, func
from app.core.database import Base


class ShiftAssignment(Base):
    __tablename__ = "shift_assignments"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    shift_id = Column(Integer, ForeignKey("shifts.id", ondelete="CASCADE"), nullable=False)
    effective_from = Column(Date, nullable=False)
    effective_to = Column(Date, nullable=True)
    created_at = Column(TIMESTAMP, server_default=func.now(), nullable=False)
    __table_args__ = (UniqueConstraint("user_id", "effective_from", name="uq_shift_assignment_start"),)
