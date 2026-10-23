from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from datetime import UTC, datetime, timedelta
from app.core.database import get_db
from app.core.config import settings
from app.core.security import verify_password, create_access_token, decode_token, hash_password
from app.core.dependencies import get_current_user
from app.schemas.auth_schema import *
from app.models.user import User
from app.models.audit import AuditLog
from app.core.rate_limit import clear_login_failures, is_login_blocked, record_login_failure
from app.services.email_service import get_email_provider

router = APIRouter(prefix="/api/v1/auth", tags=["Authentication"])

def to_user_out(u: User) -> UserOut:
    return UserOut(
        id=str(u.id), employeeId=u.employee_id, email=u.email,
        name=f"{u.first_name} {u.last_name}", role=u.role
    )


def issue_tokens(user: User) -> tuple[str, str]:
    version = user.token_version or 0
    access = create_access_token({"sub": str(user.id), "role": user.role, "tokenVersion": version})
    refresh = create_access_token({
        "sub": str(user.id), "purpose": "refresh", "tokenVersion": version,
        "exp": datetime.now(UTC) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
    })
    return access, refresh

@router.post("/login", response_model=LoginResponse)
def login(request: Request, payload: LoginCredentials, db: Session = Depends(get_db)):
    client_ip = request.client.host if request.client else "unknown"
    rate_key = f"{client_ip}:{payload.email.lower()}"
    if is_login_blocked(rate_key):
        raise HTTPException(429, "Too many login attempts. Try again later.")

    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        record_login_failure(rate_key)
        raise HTTPException(401, "Invalid email or password")
    if user.status != "Active":
        record_login_failure(rate_key)
        raise HTTPException(403, "Account is inactive")

    clear_login_failures(rate_key)

    user.last_login = datetime.utcnow()
    db.commit()

    token, refresh_token = issue_tokens(user)
    return LoginResponse(token=token, refreshToken=refresh_token, user=to_user_out(user))


@router.post("/refresh", response_model=LoginResponse)
def refresh_token(payload: RefreshTokenRequest, db: Session = Depends(get_db)):
    data = decode_token(payload.refreshToken)
    if not data or data.get("purpose") != "refresh":
        raise HTTPException(401, "Invalid or expired refresh token")
    try:
        user_id = int(data.get("sub"))
    except (TypeError, ValueError) as exc:
        raise HTTPException(401, "Invalid refresh token subject") from exc
    user = db.get(User, user_id)
    if not user or user.status != "Active" or data.get("tokenVersion", 0) != (user.token_version or 0):
        raise HTTPException(401, "Refresh token has been revoked")
    user.token_version = (user.token_version or 0) + 1
    db.commit()
    access, rotated_refresh = issue_tokens(user)
    return LoginResponse(token=access, refreshToken=rotated_refresh, user=to_user_out(user))

@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return to_user_out(user)

@router.post("/validate-token", response_model=ValidateTokenResponse)
def validate_token(token: str):
    payload = decode_token(token)
    return ValidateTokenResponse(valid=payload is not None and not payload.get("purpose"))

@router.post("/logout", response_model=MessageResponse)
def logout(request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    user.token_version = (user.token_version or 0) + 1
    db.add(AuditLog(
        user_id=user.id,
        user_name=f"{user.first_name} {user.last_name}",
        user_role=user.role,
        action="auth.logout",
        table_affected="users",
        details={"tokenVersion": user.token_version},
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    ))
    db.commit()
    return MessageResponse(message="Logged out successfully")

@router.post("/forgot-password", response_model=MessageResponse)
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if user:
        reset_token = create_access_token({"sub": str(user.id), "purpose": "reset"})
        # TODO: send email with reset_token link — for local dev, log it
        get_email_provider().send_password_reset(user.email, reset_token)
    # Always return success (don't reveal if email exists)
    return MessageResponse(message="If the email exists, a reset link has been sent")

@router.post("/reset-password", response_model=MessageResponse)
def reset_password(request: Request, payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    data = decode_token(payload.token)
    if not data or data.get("purpose") != "reset":
        raise HTTPException(400, "Invalid or expired reset token")
    user = db.query(User).filter(User.id == int(data["sub"])).first()
    if not user:
        raise HTTPException(404, "User not found")
    user.password_hash = hash_password(payload.password)
    user.token_version = (user.token_version or 0) + 1
    db.add(AuditLog(
        user_id=user.id,
        user_name=f"{user.first_name} {user.last_name}",
        user_role=user.role,
        action="auth.password_reset",
        table_affected="users",
        details={"tokenVersion": user.token_version},
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    ))
    db.commit()
    return MessageResponse(message="Password reset successful")
