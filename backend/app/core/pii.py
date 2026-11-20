"""Application-level encryption for sensitive user fields.

The database stores Fernet ciphertext; the key is derived from the required
application SECRET_KEY and must be supplied through deployment secret
management. Existing plaintext values are read for backward compatibility and
are encrypted the next time the record is written.
"""

import base64
import hashlib

from cryptography.fernet import Fernet, InvalidToken
from sqlalchemy.types import TypeDecorator, String
from sqlalchemy import text

from app.core.config import settings


def _fernet() -> Fernet:
    key = base64.urlsafe_b64encode(hashlib.sha256(settings.SECRET_KEY.encode()).digest())
    return Fernet(key)


def is_encrypted(value: str | None) -> bool:
    if not value:
        return True
    try:
        _fernet().decrypt(value.encode())
        return True
    except (InvalidToken, ValueError):
        return False


def reencrypt_legacy_phone_values(db, apply: bool = False) -> dict[str, int]:
    """Report or rewrite legacy plaintext phone values.

    The utility is deliberately dry-run by default. It uses plain SQL to
    inspect storage so the ORM type decorator does not hide legacy values.
    """
    from app.models.user import User

    rows = db.execute(text("SELECT id, phone FROM users WHERE phone IS NOT NULL AND phone <> ''")).all()
    legacy = [(user_id, value) for user_id, value in rows if not is_encrypted(value)]
    if apply:
        for user_id, value in legacy:
            user = db.get(User, user_id)
            db.expire(user, ["phone"])
            user.phone = value
        db.commit()
    return {"scanned": len(rows), "legacy": len(legacy), "rewritten": len(legacy) if apply else 0}


class EncryptedString(TypeDecorator[str]):
    impl = String
    cache_ok = True

    def load_dialect_impl(self, dialect):
        return dialect.type_descriptor(String(512))

    def process_bind_param(self, value, dialect):
        if value is None or value == "":
            return value
        return _fernet().encrypt(str(value).encode()).decode()

    def process_result_value(self, value, dialect):
        if value is None or value == "":
            return value
        try:
            return _fernet().decrypt(value.encode()).decode()
        except (InvalidToken, ValueError):
            # Allows a safe rolling migration from legacy plaintext rows.
            return value
