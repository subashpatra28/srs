from pydantic import ConfigDict
from pydantic import field_validator
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    APP_NAME: str = "SRS System API"
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    DATABASE_URL: str
    CORS_ORIGINS: str = ""

    @field_validator("SECRET_KEY")
    @classmethod
    def secure_secret_key(cls, value: str) -> str:
        if len(value) < 32 or value in {"change-me", "replace-with-a-long-random-secret"}:
            raise ValueError("SECRET_KEY must be at least 32 characters and must not be a placeholder")
        return value

    model_config = ConfigDict(env_file=".env")

settings = Settings()
