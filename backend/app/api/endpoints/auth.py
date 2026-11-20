from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy.orm import Session
from datetime import UTC, datetime, timedelta
from secrets import randbelow
from app.core.database import get_db
from app.core.config import settings
from app.core.security import verify_password, create_access_token, decode_token, hash_password, generate_totp_secret, verify_totp
from app.core.dependencies import get_current_user
from app.schemas.auth_schema import *
from app.models.user import User
from app.models.audit import AuditLog
from app.models.auth_session import AuthSession
from uuid import uuid4
from app.core.rate_limit import clear_login_failures, is_login_blocked, record_login_failure
from app.services.email_service import get_email_provider

router = APIRouter(prefix="/api/v1/auth", tags=["Authentication"])
REFRESH_COOKIE = "srs_refresh_token"
CAPTCHA_TOLERANCE = 8


def _set_refresh_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        REFRESH_COOKIE,
        token,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60,
        httponly=True,
        secure=settings.AUTH_COOKIE_SECURE,
        samesite=settings.AUTH_COOKIE_SAMESITE,
        domain=settings.AUTH_COOKIE_DOMAIN,
        path="/api/v1/auth",
    )


@router.get("/captcha", response_model=CaptchaChallengeResponse)
def captcha_challenge():
    target = 130 + randbelow(136)
    token = create_access_token({"purpose": "captcha", "target": target, "exp": datetime.now(UTC) + timedelta(minutes=5)})
    return CaptchaChallengeResponse(token=token, target=target)

def to_user_out(u: User) -> UserOut:
    return UserOut(
        id=str(u.id), employeeId=u.employee_id, email=u.email,
        name=f"{u.first_name} {u.last_name}", role=u.role
    )


def issue_tokens(user: User, session_id: str) -> tuple[str, str]:
    version = user.token_version or 0
    access = create_access_token({"sub": str(user.id), "role": user.role, "tokenVersion": version, "sessionId": session_id})
    refresh = create_access_token({
        "sub": str(user.id), "purpose": "refresh", "tokenVersion": version, "sessionId": session_id,
        "exp": datetime.now(UTC) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
    })
    return access, refresh

@router.post("/login", response_model=LoginResponse)
def login(response: Response, request: Request, payload: LoginCredentials, db: Session = Depends(get_db)):
    client_ip = request.client.host if request.client else "unknown"
    now = datetime.now(UTC)
    user = db.query(User).filter(User.email == payload.email).first()
    if user and user.locked_until and user.locked_until.replace(tzinfo=UTC) > now:
        raise HTTPException(423, "Account is temporarily locked. Try again later.")
    captcha = decode_token(payload.captchaToken)
    if (not captcha or captcha.get("purpose") != "captcha" or
            abs(float(payload.captchaPosition) - float(captcha.get("target", -999))) > CAPTCHA_TOLERANCE):
        raise HTTPException(400, "Captcha verification failed")
    rate_key = f"{client_ip}:{payload.email.lower()}"
    if is_login_blocked(rate_key):
        raise HTTPException(429, "Too many login attempts. Try again later.")

    if not user or not verify_password(payload.password, user.password_hash):
        if user:
            user.failed_login_attempts = (user.failed_login_attempts or 0) + 1
            if user.failed_login_attempts >= settings.LOGIN_LOCKOUT_MAX_FAILURES:
                user.locked_until = now + timedelta(minutes=settings.LOGIN_LOCKOUT_MINUTES)
            db.commit()
        record_login_failure(rate_key)
        raise HTTPException(401, "Invalid email or password")
    if user.mfa_enabled and not verify_totp(user.mfa_secret or "", payload.mfaCode or ""):
        raise HTTPException(401, "MFA verification required")
    if user.status != "Active":
        record_login_failure(rate_key)
        raise HTTPException(403, "Account is inactive")

    clear_login_failures(rate_key)
    user.failed_login_attempts = 0
    user.locked_until = None

    user.last_login = datetime.utcnow()
    db.commit()

    session_id = str(uuid4())
    db.add(AuthSession(id=session_id, user_id=user.id,
                       expires_at=now + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
                       ip_address=client_ip, user_agent=request.headers.get("user-agent")))
    db.commit()
    token, refresh_token = issue_tokens(user, session_id)
    _set_refresh_cookie(response, refresh_token)
    return LoginResponse(token=token, user=to_user_out(user))


@router.post("/refresh", response_model=LoginResponse)
def refresh_token(response: Response, request: Request, payload: RefreshTokenRequest, db: Session = Depends(get_db)):
    # Keep the explicit body value authoritative for API clients that still
    # send it; browser clients use the HttpOnly cookie with an empty body.
    refresh_token_value = payload.refreshToken or request.cookies.get(REFRESH_COOKIE)
    data = decode_token(refresh_token_value) if refresh_token_value else None
    if not data or data.get("purpose") != "refresh":
        raise HTTPException(401, "Invalid or expired refresh token")
    try:
        user_id = int(data.get("sub"))
    except (TypeError, ValueError) as exc:
        raise HTTPException(401, "Invalid refresh token subject") from exc
    user = db.get(User, user_id)
    session_id = data.get("sessionId")
    session = db.get(AuthSession, session_id) if session_id else None
    if not user or user.status != "Active" or data.get("tokenVersion", 0) != (user.token_version or 0):
        raise HTTPException(401, "Refresh token has been revoked")
    now = datetime.now(UTC).replace(tzinfo=None)
    idle_cutoff = now - timedelta(minutes=settings.SESSION_IDLE_TIMEOUT_MINUTES)
    if session_id and (not session or session.revoked_at or session.expires_at <= now or session.last_seen_at < idle_cutoff):
        raise HTTPException(401, "Session has been revoked or expired")
    if not session_id:
        user.token_version = (user.token_version or 0) + 1
    db.commit()
    access, rotated_refresh = issue_tokens(user, session_id) if session_id else issue_tokens(user, str(uuid4()))
    _set_refresh_cookie(response, rotated_refresh)
    return LoginResponse(token=access, user=to_user_out(user))

@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return to_user_out(user)

@router.get("/sessions")
def sessions(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(AuthSession).filter(AuthSession.user_id == user.id, AuthSession.revoked_at.is_(None)).order_by(AuthSession.created_at.desc()).all()
    return [{"id": row.id, "createdAt": row.created_at.isoformat(), "lastSeenAt": row.last_seen_at.isoformat(),
             "expiresAt": row.expires_at.isoformat(), "ipAddress": row.ip_address, "userAgent": row.user_agent}
            for row in rows]

@router.delete("/sessions/{session_id}")
def revoke_session(session_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    session = db.query(AuthSession).filter(AuthSession.id == session_id, AuthSession.user_id == user.id).first()
    if not session:
        raise HTTPException(404, "Session not found")
    session.revoked_at = datetime.now(UTC).replace(tzinfo=None)
    db.add(AuditLog(user_id=user.id, user_name=f"{user.first_name} {user.last_name}", user_role=user.role,
                    action="auth.session_revoked", table_affected="auth_sessions",
                    details={"sessionId": session_id}))
    db.commit()
    return {"message": "Session revoked"}

@router.post("/mfa/setup", response_model=MfaSetupResponse)
def mfa_setup(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if user.role != "Admin":
        raise HTTPException(403, "MFA setup is currently restricted to administrators")
    user.mfa_secret = generate_totp_secret()
    user.mfa_enabled = False
    db.add(AuditLog(user_id=user.id, user_name=f"{user.first_name} {user.last_name}", user_role=user.role,
                    action="auth.mfa_setup_started", table_affected="users", details={"method": "totp"}))
    db.commit()
    uri = f"otpauth://totp/SRS:{user.email}?secret={user.mfa_secret}&issuer=SRS"
    return MfaSetupResponse(secret=user.mfa_secret, otpauthUri=uri)

@router.post("/mfa/verify", response_model=MessageResponse)
def mfa_verify(payload: MfaVerifyRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if user.role != "Admin" or not user.mfa_secret:
        raise HTTPException(400, "MFA setup has not been started")
    if not verify_totp(user.mfa_secret, payload.code):
        raise HTTPException(400, "Invalid MFA code")
    user.mfa_enabled = True
    db.add(AuditLog(user_id=user.id, user_name=f"{user.first_name} {user.last_name}", user_role=user.role,
                    action="auth.mfa_enabled", table_affected="users", details={"method": "totp"}))
    db.commit()
    return MessageResponse(message="MFA enabled")

@router.post("/change-password", response_model=MessageResponse)
def change_password(request: Request, payload: ChangePasswordRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not verify_password(payload.currentPassword, user.password_hash):
        raise HTTPException(400, "Current password is incorrect")
    if payload.currentPassword == payload.newPassword:
        raise HTTPException(400, "New password must be different from current password")
    user.password_hash = hash_password(payload.newPassword)
    user.token_version = (user.token_version or 0) + 1
    db.add(AuditLog(user_id=user.id, user_name=f"{user.first_name} {user.last_name}", user_role=user.role,
                    action="auth.password_change", table_affected="users",
                    details={"tokenVersion": user.token_version},
                    ip_address=request.client.host if request.client else None,
                    user_agent=request.headers.get("user-agent")))
    db.commit()
    return MessageResponse(message="Password changed successfully")

@router.post("/validate-token", response_model=ValidateTokenResponse)
def validate_token(token: str):
    payload = decode_token(token)
    return ValidateTokenResponse(valid=payload is not None and not payload.get("purpose"))

@router.post("/logout", response_model=MessageResponse)
def logout(response: Response, request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    raw_token = request.headers.get("authorization", "").removeprefix("Bearer ")
    token_data = decode_token(raw_token) if raw_token else None
    session_id = token_data.get("sessionId") if token_data else None
    if not session_id:
        user.token_version = (user.token_version or 0) + 1
    # Revoke only the current session; legacy tokens still use token versioning.
    if session_id:
        session = db.get(AuthSession, session_id)
        if session and session.user_id == user.id:
            session.revoked_at = datetime.now(UTC).replace(tzinfo=None)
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
    response.delete_cookie(REFRESH_COOKIE, path="/api/v1/auth", domain=settings.AUTH_COOKIE_DOMAIN)
    return MessageResponse(message="Logged out successfully")

@router.post("/forgot-password", response_model=MessageResponse)
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    captcha = decode_token(payload.captchaToken)
    if (not captcha or captcha.get("purpose") != "captcha" or
            abs(float(payload.captchaPosition) - float(captcha.get("target", -999))) > CAPTCHA_TOLERANCE):
        raise HTTPException(400, "Captcha verification failed")
    user = db.query(User).filter(User.email == payload.email).first()
    if user:
        reset_token = create_access_token({"sub": str(user.id), "purpose": "reset"})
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
