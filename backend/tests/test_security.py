from datetime import UTC, datetime, timedelta
import pytest

from app.core.security import create_access_token, decode_token, hash_password, verify_password, generate_totp_secret, verify_totp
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


def test_logging_email_provider_never_logs_reset_token(monkeypatch, caplog):
    from app.services.email_service import LoggingEmailProvider
    monkeypatch.setenv("LOG_RESET_TOKEN", "true")
    token = "secret-reset-token"
    with caplog.at_level("INFO", logger="srs.email"):
        LoggingEmailProvider().send_password_reset("employee@example.com", token)
    assert token not in caplog.text


def test_totp_secret_accepts_current_code_and_rejects_invalid_code():
    secret = generate_totp_secret()
    timestamp = 1_700_000_000
    import base64, hashlib, hmac, struct
    key = base64.b32decode(secret + "=" * (-len(secret) % 8))
    digest = hmac.new(key, struct.pack(">Q", timestamp // 30), hashlib.sha1).digest()
    index = digest[-1] & 0x0F
    value = (struct.unpack(">I", digest[index:index + 4])[0] & 0x7FFFFFFF) % 1_000_000
    assert verify_totp(secret, f"{value:06d}", timestamp)
    assert not verify_totp(secret, "000000", timestamp)
