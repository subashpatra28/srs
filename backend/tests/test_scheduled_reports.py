from datetime import UTC, datetime

from app.models.scheduled_report import ScheduledReport
from app.models.email_delivery import EmailDelivery
from app.services import scheduled_report_service


class FailingProvider:
    def send_notification(self, recipient, subject, body):
        raise RuntimeError("provider unavailable")


def test_scheduled_report_failure_records_retry_and_delivery(test_database, monkeypatch):
    report = ScheduledReport(created_by=1, report_type="attendance", frequency="daily",
                             format="pdf", recipient_email="reports@example.com", enabled=True,
                             next_run_at=datetime.now(UTC).replace(tzinfo=None))
    test_database.add(report)
    test_database.commit()
    monkeypatch.setattr(scheduled_report_service, "get_email_provider", lambda: FailingProvider())

    assert scheduled_report_service.run_due_reports(test_database, datetime.now(UTC)) == 0
    test_database.refresh(report)
    assert report.retry_count == 1
    assert report.last_error == "provider unavailable"
    assert test_database.query(EmailDelivery).one().status == "failed"

