from sqlalchemy import Column, Date, ForeignKey, Integer, String, Text, TIMESTAMP, func
from app.core.database import Base


class Asset(Base):
    __tablename__ = "assets"
    id = Column(Integer, primary_key=True)
    asset_tag = Column(String(80), unique=True, nullable=False, index=True)
    name = Column(String(120), nullable=False)
    category = Column(String(50), nullable=False, default="General", server_default="General")
    status = Column(String(20), nullable=False, default="Available", server_default="Available")
    assigned_to = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    assigned_at = Column(Date, nullable=True)
    returned_at = Column(Date, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(TIMESTAMP, server_default=func.now(), nullable=False)
