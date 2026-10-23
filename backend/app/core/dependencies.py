from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import decode_token
from app.models.user import User

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/v1/auth/login")

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
    payload = decode_token(token)
    if not payload or payload.get("purpose"):
        raise HTTPException(401, "Invalid or expired token")
    try:
        user_id = int(payload.get("sub"))
    except (TypeError, ValueError) as exc:
        raise HTTPException(401, "Invalid token subject") from exc
    user = db.query(User).filter(User.id == user_id).first()
    if not user or user.status != "Active":
        raise HTTPException(401, "User not found or inactive")
    if payload.get("tokenVersion", 0) != (user.token_version or 0):
        raise HTTPException(401, "Token has been revoked")
    return user

def require_admin(user: User = Depends(get_current_user)) -> User:
    if user.role != "Admin":
        raise HTTPException(403, "Admin access required")
    return user

def require_manager_or_admin(user: User = Depends(get_current_user)) -> User:
    if user.role not in ("Admin", "Manager"):
        raise HTTPException(403, "Manager/Admin access required")
    return user
