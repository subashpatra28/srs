from datetime import UTC, datetime, timedelta
from sqlalchemy.orm import Session

from app.models.scheduled_report import ScheduledReport
from app.models.attendance import Attendance
from app.models.leave import LeaveApplication
from app.models.user import User
from app.models.email_delivery import EmailDelivery
import os
from app.services.email_service import get_email_provider


def next_run(frequency: str, current: datetime) -> datetime:
    if frequency == "daily":
        return current + timedelta(days=1)
    if frequency == "weekly":
        return current + timedelta(days=7)
    return current + timedelta(days=30)


def build_summary(report: ScheduledReport, db: Session) -> str:
    if report.report_type == "payroll":
        rows = db.query(Attendance).count()
        return f"Payroll report: {rows} attendance records are available for export as {report.format.upper()}."
    if report.report_type == "leave":
        rows = db.query(LeaveApplication).count()
        return f"Leave report: {rows} leave applications are available for export as {report.format.upper()}."
    if report.report_type == "employee":
        rows = db.query(User).filter(User.status == "Active").count()
        return f"Employee report: {rows} active employees are included in the report."
    rows = db.query(Attendance).count()
    return f"Attendance report: {rows} attendance records are available for export as {report.format.upper()}."


def run_due_reports(db: Session, now: datetime | None = None) -> int:
    current = now or datetime.now(UTC)
    due = db.query(ScheduledReport).filter(
        ScheduledReport.enabled.is_(True),
        (ScheduledReport.next_run_at.is_(None) | (ScheduledReport.next_run_at <= current)),
    ).all()
    processed = 0
    provider = get_email_provider()
    max_retries = int(os.getenv("SCHEDULED_REPORT_MAX_RETRIES", "3"))
    for report in due:
        subject = f"SRS scheduled {report.report_type} report"
        body = build_summary(report, db)
        report.last_attempt_at = current.replace(tzinfo=None)
        try:
            provider.send_notification(report.recipient_email, subject, body)
            db.add(EmailDelivery(recipient=report.recipient_email, category="scheduled_report",
                                 provider=provider.__class__.__name__, status="sent"))
            report.retry_count = 0
            report.last_error = None
            report.next_run_at = next_run(report.frequency, current)
            processed += 1
        except Exception as exc:
            report.retry_count = (report.retry_count or 0) + 1
            report.last_error = str(exc)[:500]
            db.add(EmailDelivery(recipient=report.recipient_email, category="scheduled_report",
                                 provider=provider.__class__.__name__, status="failed", error=report.last_error))
            if report.retry_count <= max_retries:
                report.next_run_at = current + timedelta(minutes=2 ** (report.retry_count - 1))
            else:
                report.enabled = False
                report.next_run_at = next_run(report.frequency, current)
    db.commit()
    return processed
