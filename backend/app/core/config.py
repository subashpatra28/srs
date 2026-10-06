from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    APP_NAME: str = "SRS System API"
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    DATABASE_URL: str
    CORS_ORIGINS: str = ""

    class Config:
        env_file = ".env"

settings = Settings()