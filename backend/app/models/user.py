from sqlalchemy import Boolean, Column, ForeignKey, Integer, String, Date, TIMESTAMP, func
from app.core.database import Base
from app.core.pii import EncryptedString

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True)
    employee_id = Column(String(50), unique=True, nullable=False)
    email = Column(String(100), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    first_name = Column(String(50), nullable=False)
    last_name = Column(String(50), nullable=False)
    role = Column(String(20), nullable=False)          # Admin / Manager / Employee
    department = Column(String(100))
    phone = Column(EncryptedString(512))
    avatar = Column(String(255))
    status = Column(String(20), default="Active")
    join_date = Column(Date)
    last_login = Column(TIMESTAMP)
    created_at = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())
    device_emp_code = Column(String(20), unique=True, nullable=True)
    manager_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    token_version = Column(Integer, nullable=False, default=0, server_default="0")
    failed_login_attempts = Column(Integer, nullable=False, default=0, server_default="0")
    locked_until = Column(TIMESTAMP, nullable=True)
    mfa_enabled = Column(Boolean, nullable=False, default=False, server_default="0")
    mfa_secret = Column(String(64), nullable=True)
    offboarded_at = Column(TIMESTAMP, nullable=True)
    offboarding_reason = Column(String(500), nullable=True)
    probation_end_date = Column(Date, nullable=True)
    probation_status = Column(String(20), nullable=False, default="Pending", server_default="Pending")
