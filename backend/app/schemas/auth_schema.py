from pydantic import BaseModel, EmailStr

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
    user: UserOut

class MessageResponse(BaseModel):
    message: str

class ValidateTokenResponse(BaseModel):
    valid: bool

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ResetPasswordRequest(BaseModel):
    token: str
    password: str