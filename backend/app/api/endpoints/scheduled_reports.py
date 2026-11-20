from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.permissions import require_permission
from app.models.scheduled_report import ScheduledReport
from app.models.user import User
from app.schemas.scheduled_reports_schema import ScheduledReportRequest, ScheduledReportOut
from app.models.audit import AuditLog

router = APIRouter(prefix="/api/v1/scheduled-reports", tags=["Scheduled reports"])
VALID_TYPES = {"attendance", "leave", "employee", "department"}
VALID_FREQUENCIES = {"daily", "weekly", "monthly"}
VALID_FORMATS = {"csv", "xlsx", "pdf"}


def validate_request(payload: ScheduledReportRequest) -> None:
    if payload.reportType not in VALID_TYPES:
        raise HTTPException(422, "Unsupported report type")
    if payload.frequency not in VALID_FREQUENCIES:
        raise HTTPException(422, "Frequency must be daily, weekly, or monthly")
    if payload.format not in VALID_FORMATS:
        raise HTTPException(422, "Format must be csv, xlsx, or pdf")


def to_out(item: ScheduledReport) -> ScheduledReportOut:
    return ScheduledReportOut(id=item.id, reportType=item.report_type, frequency=item.frequency,
        format=item.format, recipientEmail=item.recipient_email, enabled=item.enabled,
        nextRunAt=item.next_run_at, createdAt=item.created_at)


@router.get("", response_model=list[ScheduledReportOut])
def list_scheduled_reports(_: User = Depends(require_permission("settings:manage")), db: Session = Depends(get_db)):
    return [to_out(item) for item in db.query(ScheduledReport).order_by(ScheduledReport.created_at.desc()).all()]


@router.post("", response_model=ScheduledReportOut)
def create_scheduled_report(payload: ScheduledReportRequest, user: User = Depends(require_permission("settings:manage")), db: Session = Depends(get_db)):
    validate_request(payload)
    item = ScheduledReport(created_by=user.id, report_type=payload.reportType, frequency=payload.frequency,
        format=payload.format, recipient_email=payload.recipientEmail, enabled=payload.enabled, next_run_at=payload.nextRunAt)
    db.add(item); db.flush()
    db.add(AuditLog(user_id=user.id, user_name=f"{user.first_name} {user.last_name}", user_role=user.role,
                    action="scheduled_report.created", table_affected="scheduled_reports", details={"reportId": item.id, "reportType": item.report_type, "recipient": item.recipient_email}))
    db.commit(); db.refresh(item)
    return to_out(item)


@router.put("/{report_id}", response_model=ScheduledReportOut)
def update_scheduled_report(report_id: int, payload: ScheduledReportRequest, user: User = Depends(require_permission("settings:manage")), db: Session = Depends(get_db)):
    validate_request(payload)
    item = db.get(ScheduledReport, report_id)
    if not item:
        raise HTTPException(404, "Scheduled report not found")
    item.report_type, item.frequency, item.format = payload.reportType, payload.frequency, payload.format
    item.recipient_email, item.enabled, item.next_run_at = payload.recipientEmail, payload.enabled, payload.nextRunAt
    db.add(AuditLog(user_id=user.id, user_name=f"{user.first_name} {user.last_name}", user_role=user.role,
                    action="scheduled_report.updated", table_affected="scheduled_reports", details={"reportId": item.id, "reportType": item.report_type, "enabled": item.enabled}))
    db.commit(); db.refresh(item)
    return to_out(item)


@router.delete("/{report_id}")
def delete_scheduled_report(report_id: int, user: User = Depends(require_permission("settings:manage")), db: Session = Depends(get_db)):
    item = db.get(ScheduledReport, report_id)
    if not item:
        raise HTTPException(404, "Scheduled report not found")
    db.add(AuditLog(user_id=user.id, user_name=f"{user.first_name} {user.last_name}", user_role=user.role,
                    action="scheduled_report.deleted", table_affected="scheduled_reports", details={"reportId": item.id}))
    db.delete(item); db.commit()
    return {"message": "Scheduled report deleted"}
