from fastapi import Depends, HTTPException, Request
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import decode_token
from app.models.user import User
from app.models.auth_session import AuthSession
from datetime import UTC, datetime, timedelta
from app.core.config import settings

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/v1/auth/login")

def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
    request: Request = None,
) -> User:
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
    session_id = payload.get("sessionId")
    if session_id:
        session = db.get(AuthSession, session_id)
        now = datetime.now(UTC).replace(tzinfo=None)
        idle_cutoff = now - timedelta(minutes=settings.SESSION_IDLE_TIMEOUT_MINUTES)
        if (not session or session.user_id != user.id or session.revoked_at or
                session.expires_at <= now or session.last_seen_at < idle_cutoff):
            raise HTTPException(401, "Session has been revoked or expired")
        session.last_seen_at = now
        db.commit()
    if request is not None:
        request.state.audit_user = user
    return user

def require_admin(user: User = Depends(get_current_user)) -> User:
    if user.role != "Admin":
        raise HTTPException(403, "Admin access required")
    return user

def require_manager_or_admin(user: User = Depends(get_current_user)) -> User:
    if user.role not in ("Admin", "Manager"):
        raise HTTPException(403, "Manager/Admin access required")
    return user
