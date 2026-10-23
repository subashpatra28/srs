import csv
import io
import secrets
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from sqlalchemy.orm import Session
from typing import Optional
from datetime import date
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.permissions import require_permission
from app.core.security import hash_password, validate_password
from app.models.user import User
from app.models.attendance import Attendance
from app.models.leave import LeaveApplication, LeaveBalance
from app.schemas.users_schema import UserOut, UserFormData, UserSummary, ManagerAssignment

router = APIRouter(prefix="/api/v1/users", tags=["Users"])

DEFAULT_LEAVE_ALLOCATIONS = [("sick", 10), ("casual", 10), ("annual", 15), ("unpaid", 0)]

def to_user_out(u: User) -> UserOut:
    return UserOut(
        id=str(u.id), employeeId=u.employee_id, email=u.email,
        firstName=u.first_name, lastName=u.last_name, department=u.department,
        role=u.role, status=u.status, phone=u.phone,
        deviceEmpCode=u.device_emp_code,
        managerId=str(u.manager_id) if u.manager_id else None,
        createdAt=u.created_at.isoformat(),
        lastLogin=u.last_login.isoformat() if u.last_login else None
    )

@router.get("", response_model=list[UserOut])
def list_users(
    role: Optional[str] = None, department: Optional[str] = None,
    status: Optional[str] = None, search: Optional[str] = None,
    admin: User = Depends(require_permission("users:read")), db: Session = Depends(get_db)
):
    q = db.query(User)
    if role and role != "All": q = q.filter(User.role == role)
    if department and department != "All": q = q.filter(User.department == department)
    if status and status != "All": q = q.filter(User.status == status)
    if search:
        q = q.filter((User.first_name.ilike(f"%{search}%")) | (User.email.ilike(f"%{search}%")))
    return [to_user_out(u) for u in q.all()]

@router.post("", response_model=UserOut)
def create_user(payload: UserFormData, current_user: User = Depends(require_permission("users:manage")), db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(400, "Email already exists")
    if db.query(User).filter(User.employee_id == payload.employeeId).first():
        raise HTTPException(400, "Employee ID already exists")
    if payload.deviceEmpCode and db.query(User).filter(User.device_emp_code == payload.deviceEmpCode).first():
        raise HTTPException(400, "Device employee code already exists")

    if payload.password:
        try:
            validate_password(payload.password)
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc

    user = User(
        employee_id=payload.employeeId, email=payload.email,
        password_hash=hash_password(payload.password or "Welcome@123"),
        first_name=payload.firstName, last_name=payload.lastName,
        department=payload.department, role=payload.role, phone=payload.phone,
        device_emp_code=payload.deviceEmpCode,
        status="Active", join_date=date.today()
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    for lt, total in [("sick",10), ("casual",10), ("annual",15), ("unpaid",0)]:
        db.add(LeaveBalance(user_id=user.id, leave_type=lt, total=total, used=0, year=date.today().year))
    db.commit()

    return to_user_out(user)


@router.put("/{user_id}", response_model=UserOut)
def update_user(user_id: int, payload: UserFormData, current_user: User = Depends(require_permission("users:manage")), db: Session = Depends(get_db)):
    user = db.query(User).get(user_id)
    if not user:
        raise HTTPException(404, "User not found")
    user.first_name = payload.firstName
    user.last_name = payload.lastName
    user.department = payload.department
    user.role = payload.role
    user.phone = payload.phone
    if payload.deviceEmpCode and db.query(User).filter(User.device_emp_code == payload.deviceEmpCode, User.id != user_id).first():
        raise HTTPException(400, "Device employee code already exists")
    user.device_emp_code = payload.deviceEmpCode
    if payload.password:
        try:
            validate_password(payload.password)
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
        user.password_hash = hash_password(payload.password)
    db.commit()
    return to_user_out(user)

@router.put("/{user_id}/toggle-status", response_model=UserOut)
def toggle_status(user_id: int, admin: User = Depends(require_permission("users:manage")), db: Session = Depends(get_db)):
    user = db.query(User).get(user_id)
    if not user:
        raise HTTPException(404, "User not found")
    user.status = "Inactive" if user.status == "Active" else "Active"
    db.commit()
    db.refresh(user)
    return to_user_out(user)

@router.delete("/{user_id}")
def delete_user(user_id: int, admin: User = Depends(require_permission("users:manage")), db: Session = Depends(get_db)):
    user = db.query(User).get(user_id)
    if not user:
        raise HTTPException(404, "User not found")

    has_approvals = db.query(LeaveApplication).filter(LeaveApplication.approver_id == user_id).first()
    if has_approvals:
        raise HTTPException(
            400,
            "This user has approved leave records and cannot be deleted. Deactivate instead."
        )

    db.delete(user)
    db.commit()
    return {"message": "User deleted"}

@router.get("/{user_id}/summary", response_model=UserSummary)
def user_summary(user_id: int, db: Session = Depends(get_db), _=Depends(get_current_user)):
    balances = db.query(LeaveBalance).filter(LeaveBalance.user_id == user_id, LeaveBalance.year == date.today().year).all()
    total_leaves = sum(b.total for b in balances)
    used_leaves = sum(b.used for b in balances)
    pending = db.query(LeaveApplication).filter(LeaveApplication.user_id == user_id, LeaveApplication.status == "Pending").count()

    att = db.query(Attendance).filter(Attendance.user_id == user_id).all()
    present = sum(1 for a in att if a.status == "present")
    absent = sum(1 for a in att if a.status == "absent")
    late = sum(1 for a in att if a.status == "late")

    return UserSummary(
        totalLeaves=total_leaves, usedLeaves=used_leaves, pendingLeaves=pending,
        totalAttendance=len(att), presentDays=present, absentDays=absent, lateDays=late
    )
# add to app/api/endpoints/users.py

@router.get("/{user_id}", response_model=UserOut)
def get_user(user_id: int, admin: User = Depends(require_permission("users:read")), db: Session = Depends(get_db)):
    user = db.query(User).get(user_id)
    if not user:
        raise HTTPException(404, "User not found")
    return to_user_out(user)


@router.post("/{user_id}/reset-password")
def reset_password(user_id: int, admin: User = Depends(require_permission("users:manage")), db: Session = Depends(get_db)):
    user = db.query(User).get(user_id)
    if not user:
        raise HTTPException(404, "User not found")

    temp_password = "Welcome@123"
    user.password_hash = hash_password(temp_password)
    db.commit()

    return {"message": "Password reset successfully", "temporaryPassword": temp_password}
@router.post("/{user_id}/initialize-leave-balance")
def initialize_leave_balance(user_id: int, admin: User = Depends(require_permission("users:manage")), db: Session = Depends(get_db)):
    user = db.query(User).get(user_id)
    if not user:
        raise HTTPException(404, "User not found")

    current_year = date.today().year
    created = 0

    for leave_type, total in DEFAULT_LEAVE_ALLOCATIONS:
        exists = db.query(LeaveBalance).filter(
            LeaveBalance.user_id == user_id,
            LeaveBalance.leave_type == leave_type,
            LeaveBalance.year == current_year
        ).first()

        if not exists:
            db.add(LeaveBalance(
                user_id=user_id, leave_type=leave_type,
                total=total, used=0, year=current_year
            ))
            created += 1

    db.commit()

    if created == 0:
        return {"message": "Leave balances already initialized for this year"}
    return {"message": f"Initialized {created} leave balance(s) for {current_year}"}


@router.put("/{user_id}/manager", response_model=UserOut)
def assign_manager(user_id: int, payload: ManagerAssignment, _: User = Depends(require_permission("users:manage")), db: Session = Depends(get_db)):
    user = db.query(User).get(user_id)
    if not user:
        raise HTTPException(404, "User not found")
    if payload.managerId == user_id:
        raise HTTPException(400, "A user cannot manage themselves")
    if payload.managerId is None:
        user.manager_id = None
    else:
        manager = db.query(User).get(payload.managerId)
        if not manager or manager.role != "Manager" or manager.status != "Active":
            raise HTTPException(400, "managerId must reference an active manager")
        if manager.department != user.department:
            raise HTTPException(400, "Manager and employee must be in the same department")
        user.manager_id = manager.id
    db.commit()
    db.refresh(user)
    return to_user_out(user)


@router.post("/import")
async def import_users(file: UploadFile = File(...), _: User = Depends(require_permission("users:manage")), db: Session = Depends(get_db)):
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(400, "Only CSV files are supported")
    raw = await file.read()
    try:
        rows = list(csv.DictReader(io.StringIO(raw.decode("utf-8-sig"))))
    except UnicodeDecodeError as exc:
        raise HTTPException(400, "CSV must use UTF-8 encoding") from exc

    required = {"employeeId", "email", "firstName", "lastName", "department", "role"}
    headers = set(rows[0].keys()) if rows else set()
    missing = sorted(required - headers)
    if missing:
        raise HTTPException(422, f"Missing required columns: {', '.join(missing)}")

    created = 0
    temporary_passwords = 0
    errors: list[dict[str, str | int]] = []
    valid_roles = {"Admin", "Manager", "Employee"}

    for row_number, row in enumerate(rows, start=2):
        try:
            employee_id = (row.get("employeeId") or "").strip()
            email = (row.get("email") or "").strip().lower()
            role = (row.get("role") or "").strip().title()
            if not employee_id or not email or not row.get("firstName") or not row.get("lastName"):
                raise ValueError("employeeId, email, firstName, and lastName are required")
            if role not in valid_roles:
                raise ValueError("role must be Admin, Manager, or Employee")
            if db.query(User).filter((User.email == email) | (User.employee_id == employee_id)).first():
                raise ValueError("email or employeeId already exists")

            password = (row.get("password") or "").strip()
            if not password:
                password = secrets.token_urlsafe(18)
                temporary_passwords += 1
            user = User(
                employee_id=employee_id, email=email, password_hash=hash_password(password),
                first_name=row["firstName"].strip(), last_name=row["lastName"].strip(),
                role=role, department=(row.get("department") or "").strip(),
                phone=(row.get("phone") or "").strip(), device_emp_code=(row.get("deviceEmpCode") or "").strip() or None,
                status="Active", join_date=date.today(),
            )
            db.add(user)
            db.flush()
            for leave_type, total in DEFAULT_LEAVE_ALLOCATIONS:
                db.add(LeaveBalance(user_id=user.id, leave_type=leave_type, total=total, used=0, year=date.today().year))
            created += 1
        except Exception as exc:
            errors.append({"row": row_number, "error": str(exc)})

    db.commit()
    return {"created": created, "temporaryPasswordsGenerated": temporary_passwords, "errors": errors}
