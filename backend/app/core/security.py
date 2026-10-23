from passlib.context import CryptContext
from jose import jwt, JWTError
from datetime import UTC, datetime, timedelta
from app.core.config import settings

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def validate_password(password: str) -> str:
    """Validate passwords before hashing them.

    Existing stored passwords remain usable; this policy applies whenever a
    password is created or changed.
    """
    if len(password) < 10:
        raise ValueError("Password must be at least 10 characters long")
    if not any(char.isupper() for char in password):
        raise ValueError("Password must contain an uppercase letter")
    if not any(char.islower() for char in password):
        raise ValueError("Password must contain a lowercase letter")
    if not any(char.isdigit() for char in password):
        raise ValueError("Password must contain a number")
    if not any(not char.isalnum() for char in password):
        raise ValueError("Password must contain a special character")
    return password


def hash_password(p: str) -> str: return pwd_context.hash(p)
def verify_password(p: str, h: str) -> bool: return pwd_context.verify(p, h)

def create_access_token(data: dict):
    to_encode = data.copy()
    if "exp" not in to_encode:
        expire = datetime.now(UTC) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
        to_encode["exp"] = expire
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

def decode_token(token: str):
    try:
        return jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    except JWTError:
        return None
