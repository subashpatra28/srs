from sqlalchemy import Boolean, Column, Integer, Numeric, String, Date, TIMESTAMP, Text, ForeignKey, func, UniqueConstraint, Computed
from app.core.database import Base

class LeaveBalance(Base):
    __tablename__ = "leave_balances"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    leave_type = Column(String(20), nullable=False)
    total = Column(Numeric(6, 2), default=0)
    used = Column(Numeric(6, 2), default=0)
    year = Column(Integer, nullable=False)
    carried_forward = Column(Numeric(6, 2), default=0, nullable=False, server_default="0")
    encashed = Column(Numeric(6, 2), default=0, nullable=False, server_default="0")
    __table_args__ = (UniqueConstraint("user_id","leave_type","year"),)

    @property
    def remaining(self):
        return self.total - self.used


class LeaveApplication(Base):
    __tablename__ = "leave_applications"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    leave_type = Column(String(20), nullable=False)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    days = Column(Numeric(6, 2), nullable=False)
    reason = Column(Text, nullable=False)
    status = Column(String(20), default="Pending")
    approver_id = Column(Integer, ForeignKey("users.id"))
    approved_date = Column(TIMESTAMP)
    rejection_reason = Column(Text)
    applied_date = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())
class LeaveType(Base):
    __tablename__ = "leave_types"
    id = Column(Integer, primary_key=True)
    code = Column(String(20), unique=True, nullable=False)
    label = Column(String(50), nullable=False)
    color = Column(String(20), default="#3b82f6")
    default_allocation = Column(Integer, default=0)
    carry_forward_limit = Column(Integer, default=0, nullable=False, server_default="0")
    is_active = Column(Boolean, default=True)
