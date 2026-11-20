from datetime import date, time

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.permissions import require_permission
from app.models.audit import AuditLog
from app.models.shift import Shift
from app.models.user import User
from app.models.shift_assignment import ShiftAssignment

router = APIRouter(prefix="/api/v1/shifts", tags=["Shifts"])


def serialize(item: Shift) -> dict:
    return {"id": item.id, "name": item.name, "startTime": item.start_time.strftime("%H:%M"),
            "endTime": item.end_time.strftime("%H:%M"), "graceMinutes": item.grace_minutes, "isActive": item.is_active}


@router.get("")
def list_shifts(_: User = Depends(require_permission("users:read")), db: Session = Depends(get_db)):
    return [serialize(item) for item in db.query(Shift).order_by(Shift.name).all()]


@router.post("")
def create_shift(payload: dict, admin: User = Depends(require_permission("users:manage")), db: Session = Depends(get_db)):
    name = str(payload.get("name", "")).strip()[:80]
    if not name:
        raise HTTPException(422, "name is required")
    if db.query(Shift).filter(Shift.name == name).first():
        raise HTTPException(409, "Shift already exists")
    try:
        start = time.fromisoformat(payload["startTime"])
        end = time.fromisoformat(payload["endTime"])
    except (KeyError, ValueError) as exc:
        raise HTTPException(422, "startTime and endTime must use HH:MM") from exc
    item = Shift(name=name, start_time=start, end_time=end, grace_minutes=max(0, min(180, int(payload.get("graceMinutes", 15)))))
    db.add(item)
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="shift.created", table_affected="shifts", details={"name": name}))
    db.commit(); db.refresh(item)
    return serialize(item)


@router.get("/assignments")
def list_assignments(user_id: int | None = None, admin: User = Depends(require_permission("users:read")), db: Session = Depends(get_db)):
    query = db.query(ShiftAssignment, Shift, User).join(Shift, ShiftAssignment.shift_id == Shift.id).join(User, ShiftAssignment.user_id == User.id)
    if user_id is not None:
        query = query.filter(ShiftAssignment.user_id == user_id)
    if admin.role == "Manager":
        query = query.filter(User.department == admin.department)
    return [{"id": item.id, "userId": employee.id, "employeeId": employee.employee_id,
             "shiftId": shift.id, "shiftName": shift.name, "effectiveFrom": item.effective_from.isoformat(),
             "effectiveTo": item.effective_to.isoformat() if item.effective_to else None}
            for item, shift, employee in query.order_by(ShiftAssignment.effective_from.desc()).all()]


@router.post("/{shift_id}/assign/{user_id}")
def assign_shift(shift_id: int, user_id: int, payload: dict, admin: User = Depends(require_permission("users:manage")), db: Session = Depends(get_db)):
    shift = db.get(Shift, shift_id)
    employee = db.get(User, user_id)
    if not shift or not employee:
        raise HTTPException(404, "Shift or user not found")
    try:
        effective_from = date.fromisoformat(payload.get("effectiveFrom", date.today().isoformat()))
        effective_to = date.fromisoformat(payload["effectiveTo"]) if payload.get("effectiveTo") else None
    except ValueError as exc:
        raise HTTPException(422, "effective dates must use YYYY-MM-DD") from exc
    if effective_to and effective_to < effective_from:
        raise HTTPException(422, "effectiveTo must be on or after effectiveFrom")
    existing = db.query(ShiftAssignment).filter(ShiftAssignment.user_id == user_id,
        ShiftAssignment.effective_from == effective_from).first()
    if existing:
        existing.shift_id = shift_id; existing.effective_to = effective_to; item = existing
    else:
        item = ShiftAssignment(user_id=user_id, shift_id=shift_id, effective_from=effective_from, effective_to=effective_to)
        db.add(item)
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="shift.assigned", table_affected="shift_assignments",
                    details={"userId": user_id, "shiftId": shift_id, "effectiveFrom": effective_from.isoformat()}))
    db.commit(); db.refresh(item)
    return {"id": item.id, "userId": user_id, "shiftId": shift_id, "effectiveFrom": effective_from.isoformat(),
            "effectiveTo": effective_to.isoformat() if effective_to else None}
