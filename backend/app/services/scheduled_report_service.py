from datetime import UTC, datetime, timedelta
from sqlalchemy.orm import Session

from app.models.scheduled_report import ScheduledReport
from app.models.attendance import Attendance
from app.models.leave import LeaveApplication
from app.models.user import User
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
    for report in due:
        subject = f"SRS scheduled {report.report_type} report"
        body = build_summary(report, db)
        provider.send_notification(report.recipient_email, subject, body)
        report.next_run_at = next_run(report.frequency, current)
        processed += 1
    db.commit()
    return processed
