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
    AUTH_COOKIE_SECURE: bool = False
    AUTH_COOKIE_SAMESITE: str = "lax"
    AUTH_COOKIE_DOMAIN: str | None = None
    LOGIN_LOCKOUT_MAX_FAILURES: int = 5
    LOGIN_LOCKOUT_MINUTES: int = 15
    SESSION_IDLE_TIMEOUT_MINUTES: int = 480
    ATTENDANCE_RETENTION_DAYS: int = 2555
    LEAVE_RETENTION_DAYS: int = 2555
    AUDIT_RETENTION_DAYS: int = 2555
    NOTIFICATION_RETENTION_DAYS: int = 365
    EMAIL_DELIVERY_RETENTION_DAYS: int = 365
    PROBATION_ALERT_DAYS: int = 30
    ONBOARDING_ALERT_DAYS: int = 7
    DB_SLOW_QUERY_MS: float = 500.0
    DASHBOARD_CACHE_TTL_SECONDS: float = 15.0
    OVERTIME_MIN_MINUTES: int = 0
    OVERTIME_MAX_MINUTES: int = 1440
    OVERTIME_ROUNDING_MINUTES: int = 1
    DATA_RESIDENCY_REGION: str = "unspecified"
    DATA_RESIDENCY_POLICY_STATUS: str = "unapproved"

    @field_validator("SECRET_KEY")
    @classmethod
    def secure_secret_key(cls, value: str) -> str:
        if len(value) < 32 or value in {"change-me", "replace-with-a-long-random-secret"}:
            raise ValueError("SECRET_KEY must be at least 32 characters and must not be a placeholder")
        return value

    @field_validator("DATA_RESIDENCY_POLICY_STATUS")
    @classmethod
    def valid_residency_policy_status(cls, value: str) -> str:
        normalized = value.strip().lower()
        if normalized not in {"unapproved", "approved", "exception"}:
            raise ValueError("DATA_RESIDENCY_POLICY_STATUS must be unapproved, approved, or exception")
        return normalized

    model_config = ConfigDict(env_file=".env")

settings = Settings()
