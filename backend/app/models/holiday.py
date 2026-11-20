from sqlalchemy import Column, Date, Integer, String, UniqueConstraint
from app.core.database import Base


class Holiday(Base):
    __tablename__ = "holidays"
    id = Column(Integer, primary_key=True)
    holiday_date = Column(Date, nullable=False)
    name = Column(String(120), nullable=False)
    __table_args__ = (UniqueConstraint("holiday_date"),)
