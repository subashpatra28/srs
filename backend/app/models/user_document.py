from sqlalchemy import Column, Date, Integer, String, TIMESTAMP, ForeignKey, func
from app.core.database import Base


class UserDocument(Base):
    __tablename__ = "user_documents"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    original_name = Column(String(255), nullable=False)
    stored_name = Column(String(255), nullable=False, unique=True)
    content_type = Column(String(100), nullable=False)
    size_bytes = Column(Integer, nullable=False)
    expires_at = Column(Date, nullable=True)
    created_at = Column(TIMESTAMP, server_default=func.now())
