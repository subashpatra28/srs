from pydantic import BaseModel, EmailStr, field_validator
from app.core.security import validate_password

class LoginCredentials(BaseModel):
    email: EmailStr
    password: str
    captchaToken: str
    captchaPosition: float
    mfaCode: str | None = None

class MfaSetupResponse(BaseModel):
    secret: str
    otpauthUri: str

class MfaVerifyRequest(BaseModel):
    code: str

class CaptchaChallengeResponse(BaseModel):
    token: str
    target: int

class UserOut(BaseModel):
    id: str
    employeeId: str
    email: str
    name: str
    role: str

class LoginResponse(BaseModel):
    token: str
    refreshToken: str | None = None
    user: UserOut


class RefreshTokenRequest(BaseModel):
    refreshToken: str | None = None

class MessageResponse(BaseModel):
    message: str

class ValidateTokenResponse(BaseModel):
    valid: bool

class ForgotPasswordRequest(BaseModel):
    email: EmailStr
    captchaToken: str
    captchaPosition: float

class ResetPasswordRequest(BaseModel):
    token: str
    password: str

    @field_validator("password")
    @classmethod
    def password_policy(cls, value: str) -> str:
        return validate_password(value)

class ChangePasswordRequest(BaseModel):
    currentPassword: str
    newPassword: str

    @field_validator("newPassword")
    @classmethod
    def new_password_policy(cls, value: str) -> str:
        return validate_password(value)
