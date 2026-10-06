from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime
from app.core.database import get_db
from app.core.security import verify_password, create_access_token, decode_token, hash_password
from app.core.dependencies import get_current_user
from app.schemas.auth_schema import *
from app.models.user import User

router = APIRouter(prefix="/api/v1/auth", tags=["Authentication"])

def to_user_out(u: User) -> UserOut:
    return UserOut(
        id=str(u.id), employeeId=u.employee_id, email=u.email,
        name=f"{u.first_name} {u.last_name}", role=u.role
    )

@router.post("/login", response_model=LoginResponse)
def login(payload: LoginCredentials, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(401, "Invalid email or password")
    if user.status != "Active":
        raise HTTPException(403, "Account is inactive")

    user.last_login = datetime.utcnow()
    db.commit()

    token = create_access_token({"sub": str(user.id), "role": user.role})
    return LoginResponse(token=token, user=to_user_out(user))

@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return to_user_out(user)

@router.post("/validate-token", response_model=ValidateTokenResponse)
def validate_token(token: str):
    payload = decode_token(token)
    return ValidateTokenResponse(valid=payload is not None)

@router.post("/logout", response_model=MessageResponse)
def logout():
    # Stateless JWT — actual invalidation handled client-side (remove token)
    return MessageResponse(message="Logged out successfully")

@router.post("/forgot-password", response_model=MessageResponse)
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if user:
        reset_token = create_access_token({"sub": str(user.id), "purpose": "reset"})
        # TODO: send email with reset_token link — for local dev, log it
        print(f"[DEV] Password reset link: /reset-password/{reset_token}")
    # Always return success (don't reveal if email exists)
    return MessageResponse(message="If the email exists, a reset link has been sent")

@router.post("/reset-password", response_model=MessageResponse)
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    data = decode_token(payload.token)
    if not data or data.get("purpose") != "reset":
        raise HTTPException(400, "Invalid or expired reset token")
    user = db.query(User).filter(User.id == int(data["sub"])).first()
    if not user:
        raise HTTPException(404, "User not found")
    user.password_hash = hash_password(payload.password)
    db.commit()
    return MessageResponse(message="Password reset successful")