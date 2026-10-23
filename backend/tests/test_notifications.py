from types import SimpleNamespace

from app.services import notification_service
from app.services.scheduled_report_service import next_run
from datetime import UTC, datetime


def test_workflow_email_respects_feature_flag_and_preferences(monkeypatch):
    calls = []

    class Provider:
        def send_notification(self, recipient, subject, body):
            calls.append((recipient, subject, body))

    db = SimpleNamespace(add=lambda item: None, commit=lambda: None)
    monkeypatch.setattr(notification_service, "notification_enabled", lambda *_: True)
    monkeypatch.setattr(notification_service, "get_email_provider", lambda: Provider())
    user = SimpleNamespace(id=7, email="employee@example.com")

    monkeypatch.setenv("EMAIL_NOTIFICATIONS_ENABLED", "false")
    notification_service.send_notification_email(db, user, "leave", "Leave approved", "Approved")
    assert calls == []

    monkeypatch.setenv("EMAIL_NOTIFICATIONS_ENABLED", "true")
    notification_service.send_notification_email(db, user, "leave", "Leave approved", "Approved")
    assert calls == [("employee@example.com", "Leave approved", "Approved")]


def test_workflow_email_skips_disabled_notification_category(monkeypatch):
    calls = []

    class Provider:
        def send_notification(self, *args):
            calls.append(args)

    monkeypatch.setenv("EMAIL_NOTIFICATIONS_ENABLED", "true")
    monkeypatch.setattr(notification_service, "notification_enabled", lambda *_: False)
    monkeypatch.setattr(notification_service, "get_email_provider", lambda: Provider())
    notification_service.send_notification_email(
        SimpleNamespace(), SimpleNamespace(id=1, email="employee@example.com"), "attendance", "Updated", "Updated"
    )
    assert calls == []


def test_scheduled_report_frequency_advances_next_run():
    current = datetime(2026, 10, 23, 2, 0, tzinfo=UTC)
    assert next_run("daily", current).day == 24
    assert next_run("weekly", current).day == 30
    assert next_run("monthly", current).month == 11
