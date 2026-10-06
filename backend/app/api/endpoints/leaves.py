from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import date, datetime
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_manager_or_admin
from app.models.user import User
from app.models.leave import LeaveApplication, LeaveBalance
from app.schemas.leaves_schema import *

router = APIRouter(prefix="/api/v1/leaves", tags=["Leaves"])

def to_out(l: LeaveApplication, emp: User, approver: User = None) -> LeaveRequestOut:
    return LeaveRequestOut(
        id=str(l.id), employeeId=emp.employee_id, employeeName=f"{emp.first_name} {emp.last_name}",
        type=l.leave_type, startDate=l.start_date.isoformat(), endDate=l.end_date.isoformat(),
        days=l.days, reason=l.reason, status=l.status, appliedDate=l.applied_date.isoformat(),
        approverName=f"{approver.first_name} {approver.last_name}" if approver else None,
        rejectionReason=l.rejection_reason,
        approvedDate=l.approved_date.isoformat() if l.approved_date else None
    )

@router.get("/balance", response_model=list[LeaveBalanceOut])
def my_balance(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    balances = db.query(LeaveBalance).filter(LeaveBalance.user_id == user.id, LeaveBalance.year == date.today().year).all()
    return [LeaveBalanceOut(type=b.leave_type, total=b.total, used=b.used, remaining=b.total-b.used) for b in balances]

@router.get("/me", response_model=list[LeaveRequestOut])
def my_leaves(status: str = None, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    q = db.query(LeaveApplication).filter(LeaveApplication.user_id == user.id)
    if status and status != "All":
        q = q.filter(LeaveApplication.status == status)
    leaves = q.order_by(LeaveApplication.applied_date.desc()).all()
    out = []
    for l in leaves:
        approver = db.query(User).get(l.approver_id) if l.approver_id else None
        out.append(to_out(l, user, approver))
    return out

@router.post("", response_model=LeaveRequestOut)
def apply_leave(payload: LeaveApplyRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    start = date.fromisoformat(payload.startDate)
    end = date.fromisoformat(payload.endDate)
    if end < start:
        raise HTTPException(400, "End date must be after start date")
    if start < date.today():
        raise HTTPException(400, "Cannot apply for past dates")

    days = (end - start).days + 1

    overlap = db.query(LeaveApplication).filter(
        LeaveApplication.user_id == user.id, LeaveApplication.status.in_(["Pending","Approved"]),
        LeaveApplication.start_date <= end, LeaveApplication.end_date >= start
    ).first()
    if overlap:
        raise HTTPException(400, "Overlapping leave application exists")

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
    return to_out(leave, user)

@router.get("/pending", response_model=list[LeaveRequestOut])
def pending_leaves(manager: User = Depends(require_manager_or_admin), db: Session = Depends(get_db)):
    q = db.query(LeaveApplication, User).join(User, LeaveApplication.user_id == User.id)\
        .filter(LeaveApplication.status == "Pending")
    if manager.role == "Manager":
        q = q.filter(User.department == manager.department)
    return [to_out(l, u) for l, u in q.all()]

@router.get("/history", response_model=list[LeaveRequestOut])
def leave_history(manager: User = Depends(require_manager_or_admin), db: Session = Depends(get_db)):
    q = db.query(LeaveApplication, User).join(User, LeaveApplication.user_id == User.id)\
        .filter(LeaveApplication.status.in_(["Approved","Rejected"]))
    if manager.role == "Manager":
        q = q.filter(User.department == manager.department)
    results = []
    for l, u in q.all():
        approver = db.query(User).get(l.approver_id) if l.approver_id else None
        results.append(to_out(l, u, approver))
    return results

@router.get("/{leave_id}", response_model=LeaveRequestOut)
def leave_details(leave_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    l = db.query(LeaveApplication).get(leave_id)
    if not l:
        raise HTTPException(404, "Leave not found")
    emp = db.query(User).get(l.user_id)
    approver = db.query(User).get(l.approver_id) if l.approver_id else None
    return to_out(l, emp, approver)

@router.post("/{leave_id}/approve", response_model=LeaveRequestOut)
def approve_leave(leave_id: int, manager: User = Depends(require_manager_or_admin), db: Session = Depends(get_db)):
    l = db.query(LeaveApplication).get(leave_id)
    if not l:
        raise HTTPException(404, "Leave not found")

    l.status = "Approved"
    l.approver_id = manager.id
    l.approved_date = datetime.utcnow()

    if l.leave_type != "unpaid":
        balance = db.query(LeaveBalance).filter(
            LeaveBalance.user_id == l.user_id, LeaveBalance.leave_type == l.leave_type,
            LeaveBalance.year == date.today().year
        ).first()
        balance.used += l.days

    db.commit()
    emp = db.query(User).get(l.user_id)
    return to_out(l, emp, manager)

@router.post("/{leave_id}/reject", response_model=LeaveRequestOut)
def reject_leave(leave_id: int, payload: LeaveRejectRequest, manager: User = Depends(require_manager_or_admin), db: Session = Depends(get_db)):
    l = db.query(LeaveApplication).get(leave_id)
    if not l:
        raise HTTPException(404, "Leave not found")
    l.status = "Rejected"
    l.approver_id = manager.id
    l.rejection_reason = payload.rejectionReason
    l.approved_date = datetime.utcnow()
    db.commit()
    emp = db.query(User).get(l.user_id)
    return to_out(l, emp, manager)

@router.post("/{leave_id}/cancel")
def cancel_leave(leave_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    l = db.query(LeaveApplication).get(leave_id)
    if not l or l.user_id != user.id:
        raise HTTPException(404, "Leave not found")
    if l.status != "Pending":
        raise HTTPException(400, "Only pending leaves can be cancelled")
    db.delete(l)
    db.commit()
    return {"message": "Leave cancelled"}