from pydantic import BaseModel, EmailStr, field_validator
from app.core.security import validate_password

class LoginCredentials(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: str
    employeeId: str
    email: str
    name: str
    role: str

class LoginResponse(BaseModel):
    token: str
    refreshToken: str
    user: UserOut


class RefreshTokenRequest(BaseModel):
    refreshToken: str

class MessageResponse(BaseModel):
    message: str

class ValidateTokenResponse(BaseModel):
    valid: bool

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ResetPasswordRequest(BaseModel):
    token: str
    password: str

    @field_validator("password")
    @classmethod
    def password_policy(cls, value: str) -> str:
        return validate_password(value)
