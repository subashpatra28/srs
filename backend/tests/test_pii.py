from app.core.pii import _fernet, reencrypt_legacy_phone_values
from app.models.user import User
from sqlalchemy import text


def test_sensitive_phone_is_encrypted_at_rest(test_database):
    user = User(employee_id="PII-001", email="pii@example.com", password_hash="hash",
                first_name="Pii", last_name="Test", role="Employee", phone="+919876543210")
    test_database.add(user)
    test_database.commit()
    test_database.expire_all()

    assert test_database.query(User).filter(User.id == user.id).one().phone == "+919876543210"
    raw = test_database.execute(text("SELECT phone FROM users WHERE id = :id"), {"id": user.id}).scalar_one()
    assert raw != "+919876543210"
    assert _fernet().decrypt(raw.encode()).decode() == "+919876543210"


def test_legacy_phone_reencryption_is_dry_run_then_apply(test_database):
    user = User(employee_id="PII-002", email="legacy-pii@example.com", password_hash="hash",
                first_name="Legacy", last_name="Pii", role="Employee", phone="+911234567890")
    test_database.add(user)
    test_database.commit()
    test_database.execute(text("UPDATE users SET phone = :phone WHERE id = :id"),
                          {"phone": "+911234567890", "id": user.id})
    test_database.commit()

    assert reencrypt_legacy_phone_values(test_database) == {"scanned": 1, "legacy": 1, "rewritten": 0}
    assert reencrypt_legacy_phone_values(test_database, apply=True) == {"scanned": 1, "legacy": 1, "rewritten": 1}
    raw = test_database.execute(text("SELECT phone FROM users WHERE id = :id"), {"id": user.id}).scalar_one()
    assert _fernet().decrypt(raw.encode()).decode() == "+911234567890"
