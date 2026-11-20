import hashlib
import hmac
import secrets
from app.core.config import settings


def hash_device_api_key(value: str) -> str:
    return hmac.new(settings.SECRET_KEY.encode(), value.encode(), hashlib.sha256).hexdigest()


def valid_device_api_key(expected: str | None, supplied: str | None, expected_hash: str | None = None) -> bool:
    """Validate an integration key without revealing timing information."""
    if not supplied or (not expected and not expected_hash):
        return False
    if expected_hash:
        return secrets.compare_digest(expected_hash, hash_device_api_key(supplied))
    # Compatibility path for legacy devices; newly generated keys are hashed.
    return bool(expected) and secrets.compare_digest(expected, supplied)
