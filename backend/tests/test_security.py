from datetime import UTC, datetime, timedelta
import pytest

from app.core.security import create_access_token, decode_token, hash_password, verify_password
from app.core.config import Settings
from pydantic import ValidationError


def test_password_hash_round_trip():
    password = "CorrectHorseBatteryStaple!"
    hashed = hash_password(password)

    assert hashed != password
    assert verify_password(password, hashed)
    assert not verify_password("wrong-password", hashed)


def test_settings_reject_weak_secret_key():
    with pytest.raises(ValidationError):
        Settings(SECRET_KEY="short", DATABASE_URL="sqlite://")


def test_settings_accept_strong_secret_key():
    configured = Settings(SECRET_KEY="s" * 48, DATABASE_URL="sqlite://")
    assert len(configured.SECRET_KEY) == 48


def test_access_token_contains_subject_and_expiry():
    token = create_access_token({"sub": "42", "role": "Admin"})
    payload = decode_token(token)

    assert payload is not None
    assert payload["sub"] == "42"
    assert payload["role"] == "Admin"
    assert datetime.fromtimestamp(payload["exp"]) > datetime.now()


def test_expired_access_token_is_rejected():
    token = create_access_token({"sub": "42", "exp": datetime.now(UTC) - timedelta(minutes=1)})

    assert decode_token(token) is None


def test_reset_token_keeps_its_purpose_claim():
    token = create_access_token({"sub": "42", "purpose": "reset"})
    payload = decode_token(token)

    assert payload is not None
    assert payload["purpose"] == "reset"
