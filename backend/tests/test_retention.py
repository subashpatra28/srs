from datetime import datetime, timedelta

from app.core import config
from app.models.audit import AuditLog
from app.models.notification import Notification
from app.services.retention_service import purge_retained_records


def test_retention_is_dry_run_by_default(test_database, monkeypatch):
    monkeypatch.setattr(config.settings, "AUDIT_RETENTION_DAYS", 30)
    old = datetime.utcnow() - timedelta(days=31)
    test_database.add(AuditLog(action="old.event", created_at=old))
    test_database.commit()

    counts = purge_retained_records(test_database, apply=False, now=datetime.utcnow())
    assert counts["audit"] == 1
    assert test_database.query(AuditLog).count() == 1


def test_retention_apply_deletes_eligible_records(test_database, monkeypatch):
    monkeypatch.setattr(config.settings, "NOTIFICATION_RETENTION_DAYS", 30)
    old = datetime.utcnow() - timedelta(days=31)
    test_database.add(Notification(user_id=1, type="system", title="old", message="old", created_at=old))
    test_database.commit()

    purge_retained_records(test_database, apply=True, now=datetime.utcnow())
    assert test_database.query(Notification).count() == 0
