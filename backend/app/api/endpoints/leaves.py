from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from datetime import UTC, date, datetime
from decimal import Decimal
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_admin
from app.core.permissions import require_permission
from app.models.user import User
from app.models.leave import LeaveApplication, LeaveBalance, LeaveType
from app.models.settings import SystemSettings
from app.models.audit import AuditLog
from app.services.notification_service import notification_enabled, send_notification_email
from app.services.leave_rules import calculate_leave_days
from app.models.notification import Notification   # ✅ NEW import
from app.schemas.leaves_schema import *

router = APIRouter(prefix="/api/v1/leaves", tags=["Leaves"])

def approval_levels(db: Session) -> int:
    settings = db.query(SystemSettings).first()
    return max(1, min(2, settings.leave_approval_levels if settings else 1))


def leave_type_out(item: LeaveType) -> LeaveTypeOut:
    return LeaveTypeOut(
        code=item.code, label=item.label, color=item.color,
        defaultAllocation=item.default_allocation, isActive=item.is_active, carryForwardLimit=item.carry_forward_limit,
    )


@router.get("/types", response_model=list[LeaveTypeOut])
def list_leave_types(_: User = Depends(get_current_user), db: Session = Depends(get_db)):
    active_types = db.query(LeaveType).filter(LeaveType.is_active.is_(True)).order_by(LeaveType.label).all()
    if not active_types:
        defaults = [
            ("sick", "Sick Leave", "#f59e0b", 10),
            ("casual", "Casual Leave", "#3b82f6", 10),
            ("annual", "Annual Leave", "#10b981", 15),
            ("unpaid", "Unpaid Leave", "#6b7280", 0),
        ]
        for code, label, color, allocation in defaults:
            item = db.query(LeaveType).filter(LeaveType.code == code).first()
            if item is None:
                item = LeaveType(code=code, label=label, color=color, default_allocation=allocation, is_active=True)
                db.add(item)
            else:
                item.is_active = True
        db.commit()
        active_types = db.query(LeaveType).filter(LeaveType.is_active.is_(True)).order_by(LeaveType.label).all()
    return [leave_type_out(item) for item in active_types]


@router.post("/types", response_model=LeaveTypeOut)
def create_leave_type(payload: LeaveTypeRequest, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    code = payload.code.strip().lower()
    if not code or not code.replace("-", "").isalnum():
        raise HTTPException(422, "Leave type code may contain only letters, numbers, and hyphens")
    if db.query(LeaveType).filter(LeaveType.code == code).first():
        raise HTTPException(409, "Leave type code already exists")
    item = LeaveType(
        code=code, label=payload.label.strip(), color=payload.color,
        default_allocation=payload.defaultAllocation, is_active=payload.isActive,
        carry_forward_limit=max(0, payload.carryForwardLimit),
    )
    db.add(item)
    db.flush()
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="leave_type.created", table_affected="leave_types",
                    details={"code": item.code, "label": item.label, "defaultAllocation": item.default_allocation, "carryForwardLimit": item.carry_forward_limit}))
    db.commit()
    db.refresh(item)
    return leave_type_out(item)


def to_out(l: LeaveApplication, emp: User, approver: User = None) -> LeaveRequestOut:
    return LeaveRequestOut(
        id=str(l.id), employeeId=emp.employee_id, employeeName=f"{emp.first_name} {emp.last_name}",
        type=l.leave_type, startDate=l.start_date.isoformat(), endDate=l.end_date.isoformat(),
        days=l.days, reason=l.reason, status=l.status, appliedDate=l.applied_date.isoformat(),
        approverName=f"{approver.first_name} {approver.last_name}" if approver else None,
        rejectionReason=l.rejection_reason,
        approvedDate=l.approved_date.isoformat() if l.approved_date else None
    )


def notify_new_leave_application(leave: LeaveApplication, emp: User, db: Session) -> None:
    recipients = db.query(User).filter(
        User.status == "Active",
        User.id != emp.id,
        (User.role == "Admin") |
        ((User.role == "Manager") & (User.department == emp.department))
    ).all()

    if not recipients:
        print("[WARNING] No recipients found for leave notification!")
        return

    title = "New Leave Application"
    message = f"{emp.first_name} {emp.last_name} applied for {leave.days} day(s) of {leave.leave_type} leave"

    for recipient in recipients:
        if not notification_enabled(db, recipient.id, "approval"):
            continue
        notif = Notification(
            user_id=recipient.id,
            type="approval",
            priority="medium",   # ✅ lowercase — matches CHECK constraint
            title=title,
            message=message,
            is_read=False,
            action_url=f"/leaves/{leave.id}",
            metadata_json={"leaveId": str(leave.id), "employeeId": emp.employee_id}
        )
        db.add(notif)
        send_notification_email(db, recipient, "approval", title, message)

    db.commit()


def notify_leave_decision(leave: LeaveApplication, emp: User, approver: User, db: Session) -> None:
    decision = "approved" if leave.status == "Approved" else "rejected"
    title = f"Leave {decision.capitalize()}"
    message = f"Your {leave.leave_type} leave request ({leave.start_date} to {leave.end_date}) was {decision} by {approver.first_name} {approver.last_name}"
    if leave.status == "Rejected" and leave.rejection_reason:
        message += f". Reason: {leave.rejection_reason}"

    if not notification_enabled(db, emp.id, "leave"):
        return

    notif = Notification(
        user_id=emp.id,
        type="leave",
        priority="high" if leave.status == "Rejected" else "medium",   # ✅ lowercase
        title=title,
        message=message,
        is_read=False,
        action_url=f"/leaves/{leave.id}",
        metadata_json={"leaveId": str(leave.id), "status": leave.status}
    )
    db.add(notif)
    send_notification_email(db, emp, "leave", title, message)
    db.commit()
@router.get("/balance", response_model=list[LeaveBalanceOut])
def my_balance(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    balances = db.query(LeaveBalance).filter(LeaveBalance.user_id == user.id, LeaveBalance.year == date.today().year).all()
    return [LeaveBalanceOut(type=b.leave_type, total=float(b.total), used=float(b.used), remaining=float(b.total-b.used), carriedForward=float(b.carried_forward or 0), encashed=float(b.encashed or 0)) for b in balances]


@router.post("/encash")
def encash_leave(payload: dict, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    leave_type = str(payload.get("type", "")).strip().lower()
    try:
        days = float(payload.get("days", 0))
    except (TypeError, ValueError) as exc:
        raise HTTPException(422, "days must be numeric") from exc
    if days <= 0:
        raise HTTPException(422, "days must be positive")
    balance = db.query(LeaveBalance).filter(LeaveBalance.user_id == user.id,
        LeaveBalance.leave_type == leave_type, LeaveBalance.year == date.today().year).first()
    requested_days = Decimal(str(days))
    if not balance or requested_days > (balance.total - balance.used - balance.encashed):
        raise HTTPException(400, "Insufficient balance for encashment")
    balance.encashed += requested_days
    db.add(AuditLog(user_id=user.id, user_name=f"{user.first_name} {user.last_name}", user_role=user.role,
                    action="leave.encashed", table_affected="leave_balances",
                    details={"type": leave_type, "days": float(requested_days), "year": date.today().year}))
    db.commit()
    return {"type": leave_type, "days": float(requested_days), "encashed": float(balance.encashed), "status": "Recorded for payroll"}


@router.get("/me", response_model=list[LeaveRequestOut])
def my_leaves(status: str = None, limit: int = Query(100, ge=1, le=500), offset: int = Query(0, ge=0), user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    q = db.query(LeaveApplication).filter(LeaveApplication.user_id == user.id)
    if status and status != "All":
        q = q.filter(LeaveApplication.status == status)
    leaves = q.order_by(LeaveApplication.applied_date.desc()).offset(offset).limit(limit).all()
    out = []
    for l in leaves:
        approver = db.get(User, l.approver_id) if l.approver_id else None
        out.append(to_out(l, user, approver))
    return out


@router.post("", response_model=LeaveRequestOut)
def apply_leave(payload: LeaveApplyRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(User).filter(User.id == user.id).with_for_update().first()
    try:
        start = date.fromisoformat(payload.startDate)
        end = date.fromisoformat(payload.endDate)
    except ValueError as exc:
        raise HTTPException(400, "Leave dates must use YYYY-MM-DD format") from exc
    if start < date.today():
        raise HTTPException(400, "Cannot apply for past dates")

    try:
        half_day_date = date.fromisoformat(payload.halfDayDate) if payload.halfDayDate else None
        if half_day_date and not (start <= half_day_date <= end):
            raise ValueError("Half-day date must be within the selected leave dates")
        if half_day_date and payload.halfDayPeriod not in ("first_half", "second_half"):
            raise ValueError("Half-day period must be first_half or second_half")
        days = calculate_leave_days(start, end, payload.duration, bool(half_day_date))
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc

    overlap = db.query(LeaveApplication).filter(
        LeaveApplication.user_id == user.id, LeaveApplication.status.in_(["Pending","Approved"]),
        LeaveApplication.start_date <= end, LeaveApplication.end_date >= start
    ).first()
    if overlap:
        raise HTTPException(400, "Overlapping leave application exists")

    leave_type = db.query(LeaveType).filter(LeaveType.code == payload.type, LeaveType.is_active.is_(True)).first()
    if not leave_type:
        raise HTTPException(400, "Unknown or inactive leave type")
    if payload.type != "unpaid":
        balance = db.query(LeaveBalance).filter(
            LeaveBalance.user_id == user.id, LeaveBalance.leave_type == payload.type,
            LeaveBalance.year == date.today().year
        ).first()
        if not balance or (balance.total - balance.used) < days:
            raise HTTPException(400, "Insufficient leave balance")

    leave = LeaveApplication(user_id=user.id, leave_type=payload.type, start_date=start,
                          end_date=end, days=days, reason=payload.reason, status="Pending")
    db.add(leave)
    db.commit()
    db.refresh(leave)

    try:
        notify_new_leave_application(leave, user, db)
    except Exception as e:
        db.rollback()
        print(f"[ERROR] Failed to create leave notification: {e}")

    return to_out(leave, user)


@router.get("/pending", response_model=list[LeaveRequestOut])
def pending_leaves(limit: int = Query(100, ge=1, le=500), offset: int = Query(0, ge=0), manager: User = Depends(require_permission("leave:approve")), db: Session = Depends(get_db)):
    q = db.query(LeaveApplication, User).join(User, LeaveApplication.user_id == User.id)\
        .filter(LeaveApplication.status.in_(["Pending", "Awaiting HR"]))
    if manager.role == "Manager":
        q = q.filter(User.department == manager.department)
    return [to_out(l, u) for l, u in q.offset(offset).limit(limit).all()]


@router.get("/history", response_model=list[LeaveRequestOut])
def leave_history(limit: int = Query(100, ge=1, le=500), offset: int = Query(0, ge=0), manager: User = Depends(require_permission("leave:approve")), db: Session = Depends(get_db)):
    q = db.query(LeaveApplication, User).join(User, LeaveApplication.user_id == User.id)\
        .filter(LeaveApplication.status.in_(["Approved","Rejected"]))
    if manager.role == "Manager":
        q = q.filter(User.department == manager.department)
    results = []
    for l, u in q.offset(offset).limit(limit).all():
        approver = db.get(User, l.approver_id) if l.approver_id else None
        results.append(to_out(l, u, approver))
    return results


@router.get("/calendar")
def leave_calendar(startDate: date, endDate: date, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Return leave ranges visible to the caller for calendar rendering."""
    if endDate < startDate:
        raise HTTPException(400, "endDate must be on or after startDate")
    q = db.query(LeaveApplication, User).join(User, LeaveApplication.user_id == User.id).filter(
        LeaveApplication.start_date <= endDate,
        LeaveApplication.end_date >= startDate,
        LeaveApplication.status.in_(["Pending", "Approved"]),
    )
    if user.role == "Employee":
        q = q.filter(User.id == user.id)
    elif user.role == "Manager":
        q = q.filter(User.department == user.department)
    return [{"id": l.id, "employeeId": employee.employee_id,
             "employeeName": f"{employee.first_name} {employee.last_name}",
             "type": l.leave_type, "startDate": l.start_date.isoformat(),
             "endDate": l.end_date.isoformat(), "days": float(l.days), "status": l.status}
            for l, employee in q.order_by(LeaveApplication.start_date).all()]


@router.post("/bulk-approve")
def bulk_approve_leaves(payload: BulkLeaveApprovalRequest, manager: User = Depends(require_permission("leave:approve")), db: Session = Depends(get_db)):
    if not payload.leaveIds:
        raise HTTPException(422, "leaveIds must not be empty")
    applications = [db.get(LeaveApplication, leave_id) for leave_id in payload.leaveIds]
    if any(item is None for item in applications):
        raise HTTPException(404, "One or more leave requests were not found")
    employees = {item.user_id: db.get(User, item.user_id) for item in applications}
    for item in applications:
        employee = employees[item.user_id]
        if item.status != "Pending":
            raise HTTPException(400, "Only pending leaves can be approved")
        if not employee or (manager.role == "Manager" and manager.department != employee.department):
            raise HTTPException(403, "Managers can only approve department leave")
        if item.leave_type != "unpaid":
            balance = db.query(LeaveBalance).filter(LeaveBalance.user_id == item.user_id,
                LeaveBalance.leave_type == item.leave_type, LeaveBalance.year == date.today().year).first()
            if not balance or balance.used + item.days > balance.total:
                raise HTTPException(400, "Insufficient leave balance")
    for item in applications:
        item.status = "Approved"; item.approver_id = manager.id; item.approved_date = datetime.now(UTC)
        if item.leave_type != "unpaid":
            balance = db.query(LeaveBalance).filter(LeaveBalance.user_id == item.user_id,
                LeaveBalance.leave_type == item.leave_type, LeaveBalance.year == date.today().year).first()
            balance.used += item.days
    db.commit()
    for item in applications:
        notify_leave_decision(item, employees[item.user_id], manager, db)
    return {"approved": [item.id for item in applications]}


@router.get("/{leave_id}", response_model=LeaveRequestOut)
def leave_details(leave_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    l = db.get(LeaveApplication, leave_id)
    if not l:
        raise HTTPException(404, "Leave not found")
    emp = db.get(User, l.user_id)
    if l.user_id != user.id and not (
        user.role == "Admin" or (user.role == "Manager" and user.department == emp.department)
    ):
        raise HTTPException(403, "You do not have access to this leave request")
    approver = db.get(User, l.approver_id) if l.approver_id else None
    return to_out(l, emp, approver)


@router.post("/{leave_id}/approve", response_model=LeaveRequestOut)
def approve_leave(leave_id: int, manager: User = Depends(require_permission("leave:approve")), db: Session = Depends(get_db)):
    l = db.query(LeaveApplication).filter(LeaveApplication.id == leave_id).with_for_update().first()
    if not l:
        raise HTTPException(404, "Leave not found")
    if l.status not in ("Pending", "Awaiting HR"):
        raise HTTPException(400, "Only pending leaves can be approved")
    emp = db.get(User, l.user_id)
    if not emp:
        raise HTTPException(404, "Employee not found")
    if manager.role == "Manager" and manager.department != emp.department:
        raise HTTPException(403, "Managers can only approve department leave")
    if l.status == "Awaiting HR" and manager.role != "Admin":
        raise HTTPException(403, "Awaiting HR leaves require administrator approval")

    if manager.role == "Manager" and approval_levels(db) > 1:
        l.status = "Awaiting HR"
        l.approver_id = manager.id
        l.approved_date = datetime.now(UTC)
        db.commit()
        notify_leave_decision(l, emp, manager, db)
        return to_out(l, emp, manager)

    l.status = "Approved"
    l.approver_id = manager.id
    l.approved_date = datetime.now(UTC)

    if l.leave_type != "unpaid":
        balance = db.query(LeaveBalance).filter(
            LeaveBalance.user_id == l.user_id, LeaveBalance.leave_type == l.leave_type,
            LeaveBalance.year == date.today().year
        ).with_for_update().first()
        if not balance or balance.used + l.days > balance.total:
            raise HTTPException(400, "Insufficient leave balance")
        balance.used += l.days

    db.commit()

    # ✅ NEW: notify employee of approval
    notify_leave_decision(l, emp, manager, db)

    return to_out(l, emp, manager)


@router.post("/{leave_id}/reject", response_model=LeaveRequestOut)
def reject_leave(leave_id: int, payload: LeaveRejectRequest, manager: User = Depends(require_permission("leave:approve")), db: Session = Depends(get_db)):
    l = db.query(LeaveApplication).filter(LeaveApplication.id == leave_id).with_for_update().first()
    if not l:
        raise HTTPException(404, "Leave not found")
    if l.status not in ("Pending", "Awaiting HR"):
        raise HTTPException(400, "Only pending leaves can be rejected")
    emp = db.get(User, l.user_id)
    if not emp:
        raise HTTPException(404, "Employee not found")
    if manager.role == "Manager" and manager.department != emp.department:
        raise HTTPException(403, "Managers can only reject department leave")
    l.status = "Rejected"
    l.approver_id = manager.id
    l.rejection_reason = payload.rejectionReason
    l.approved_date = datetime.now(UTC)
    db.commit()
    emp = db.get(User, l.user_id)

    # ✅ NEW: notify employee of rejection
    notify_leave_decision(l, emp, manager, db)

    return to_out(l, emp, manager)


@router.post("/{leave_id}/cancel")
def cancel_leave(leave_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    l = db.get(LeaveApplication, leave_id)
    if not l or l.user_id != user.id:
        raise HTTPException(404, "Leave not found")
    if l.status != "Pending":
        raise HTTPException(400, "Only pending leaves can be cancelled")
    db.delete(l)
    db.commit()
    return {"message": "Leave cancelled"}
