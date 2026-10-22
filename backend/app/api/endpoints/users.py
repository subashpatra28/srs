from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional
from datetime import date
from app.core.database import get_db
from app.core.dependencies import require_admin, get_current_user
from app.core.security import hash_password
from app.models.user import User
from app.models.attendance import Attendance
from app.models.leave import LeaveApplication, LeaveBalance
from app.schemas.users_schema import UserOut, UserFormData, UserSummary

router = APIRouter(prefix="/api/v1/users", tags=["Users"])

DEFAULT_LEAVE_ALLOCATIONS = [("sick", 10), ("casual", 10), ("annual", 15), ("unpaid", 0)]

def to_user_out(u: User) -> UserOut:
    return UserOut(
        id=str(u.id), employeeId=u.employee_id, email=u.email,
        firstName=u.first_name, lastName=u.last_name, department=u.department,
        role=u.role, status=u.status, phone=u.phone,
        deviceEmpCode=u.device_emp_code,
        createdAt=u.created_at.isoformat(),
        lastLogin=u.last_login.isoformat() if u.last_login else None
    )

@router.get("", response_model=list[UserOut])
def list_users(
    role: Optional[str] = None, department: Optional[str] = None,
    status: Optional[str] = None, search: Optional[str] = None,
    admin: User = Depends(require_admin), db: Session = Depends(get_db)
):
    q = db.query(User)
    if role and role != "All": q = q.filter(User.role == role)
    if department and department != "All": q = q.filter(User.department == department)
    if status and status != "All": q = q.filter(User.status == status)
    if search:
        q = q.filter((User.first_name.ilike(f"%{search}%")) | (User.email.ilike(f"%{search}%")))
    return [to_user_out(u) for u in q.all()]

@router.post("", response_model=UserOut)
def create_user(payload: UserFormData, current_user: User = Depends(require_admin), db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(400, "Email already exists")
    if db.query(User).filter(User.employee_id == payload.employeeId).first():
        raise HTTPException(400, "Employee ID already exists")
    if payload.deviceEmpCode and db.query(User).filter(User.device_emp_code == payload.deviceEmpCode).first():
        raise HTTPException(400, "Device employee code already exists")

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
def update_user(user_id: int, payload: UserFormData, current_user: User = Depends(require_admin), db: Session = Depends(get_db)):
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
        user.password_hash = hash_password(payload.password)
    db.commit()
    return to_user_out(user)

@router.put("/{user_id}/toggle-status", response_model=UserOut)
def toggle_status(user_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    user = db.query(User).get(user_id)
    if not user:
        raise HTTPException(404, "User not found")
    user.status = "Inactive" if user.status == "Active" else "Active"
    db.commit()
    db.refresh(user)
    return to_user_out(user)

@router.delete("/{user_id}")
def delete_user(user_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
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
def get_user(user_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    user = db.query(User).get(user_id)
    if not user:
        raise HTTPException(404, "User not found")
    return to_user_out(user)


@router.post("/{user_id}/reset-password")
def reset_password(user_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    user = db.query(User).get(user_id)
    if not user:
        raise HTTPException(404, "User not found")

    temp_password = "Welcome@123"
    user.password_hash = hash_password(temp_password)
    db.commit()

    return {"message": "Password reset successfully", "temporaryPassword": temp_password}
@router.post("/{user_id}/initialize-leave-balance")
def initialize_leave_balance(user_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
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
