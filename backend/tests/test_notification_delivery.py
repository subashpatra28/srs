from datetime import datetime
from app.models.notification_delivery import NotificationDelivery
from app.models.user import User
from app.services.notification_service import retry_failed_deliveries, send_notification_channel


def test_sms_delivery_is_recorded_as_failed_without_provider(test_database):
    from app.models.user import User
    user = User(employee_id="SMS-1", email="sms@example.com", password_hash="x", first_name="Sms", last_name="User", role="Employee", phone="+911234567890")
    test_database.add(user); test_database.commit(); test_database.refresh(user)
    delivery = send_notification_channel(test_database, user, "attendance", "sms", "Subject", "Body")
    assert delivery.status == "failed"


def test_configured_channel_adapter_sends_and_records_success(test_database, monkeypatch):
    user = User(employee_id="SMS-3", email="sms3@example.com", password_hash="x", first_name="Sms", last_name="User", role="Employee", phone="+911234567892")
    test_database.add(user); test_database.commit()
    monkeypatch.setenv("SMS_PROVIDER", "test-provider")
    monkeypatch.setenv("SMS_PROVIDER_HANDLER", "test_notification_delivery:fake_sms_handler")
    delivery = send_notification_channel(test_database, user, "attendance", "sms", "Subject", "Body")
    assert delivery.status == "sent", delivery.error


def fake_sms_handler(recipient, subject, body):
    assert recipient.startswith("+")
    assert subject == "Subject"
    assert body == "Body"


def test_configured_delivery_is_requeued_with_backoff(test_database, monkeypatch):
    from app.models.user import User
    monkeypatch.setenv("SMS_PROVIDER", "example-provider")
    user = User(employee_id="SMS-2", email="sms2@example.com", password_hash="x", first_name="Sms", last_name="User", role="Employee", phone="+911234567891")
    test_database.add(user); test_database.commit(); test_database.refresh(user)
    delivery = send_notification_channel(test_database, user, "attendance", "sms", "Subject", "Body")
    delivery.status = "failed"
    test_database.commit()
    assert retry_failed_deliveries(test_database, now=datetime(2026, 1, 1)) == 1
    assert delivery.status == "queued"
    assert delivery.attempt_count == 1
def test_webhook_provider_requires_https(monkeypatch):
    from app.services.notification_service import _dispatch_channel
    monkeypatch.setenv("SMS_PROVIDER_WEBHOOK_URL", "http://localhost/hook")
    try:
        _dispatch_channel("webhook", "sms", "123", "Subject", "Body")
    except RuntimeError as exc:
        assert "HTTPS" in str(exc)
    else:
        raise AssertionError("insecure webhook URL should be rejected")


def test_webhook_provider_adds_optional_shared_secret(monkeypatch):
    from app.services import notification_service
    captured = {}

    class Response:
        status = 202
        def __enter__(self): return self
        def __exit__(self, *_): return False

    def fake_urlopen(request, timeout):
        captured["headers"] = dict(request.header_items())
        captured["timeout"] = timeout
        return Response()

    monkeypatch.setenv("PUSH_PROVIDER_WEBHOOK_URL", "https://gateway.example.test/push")
    monkeypatch.setenv("PUSH_PROVIDER_WEBHOOK_SECRET", "shared-secret")
    monkeypatch.setattr(notification_service, "urlopen", fake_urlopen)
    notification_service._dispatch_channel("webhook", "push", "42", "Subject", "Body")
    assert captured["headers"]["X-srs-webhook-secret"] == "shared-secret"
    assert captured["timeout"] == 5
