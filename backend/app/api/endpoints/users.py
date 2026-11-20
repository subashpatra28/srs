import csv
import io
import secrets
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from sqlalchemy.orm import Session
from typing import Optional
from datetime import date, datetime
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.permissions import require_permission
from app.core.security import hash_password, validate_password
from app.core.security import create_access_token
from app.services.email_service import get_email_provider
from app.core.rate_limit import clear_login_failures_for_email
from app.models.user import User
from app.models.attendance import Attendance
from app.models.leave import LeaveApplication, LeaveBalance, LeaveType
from app.models.auth_session import AuthSession
from app.models.audit import AuditLog
from app.models.user_document import UserDocument
from app.models.erasure_request import ErasureRequest
from app.models.consent import UserConsent
from app.models.notification import Notification
from app.models.email_delivery import EmailDelivery
from app.api.endpoints.documents import STORAGE_ROOT
from app.schemas.users_schema import UserOut, UserFormData, UserSummary, ManagerAssignment, PasswordUpdateRequest

router = APIRouter(prefix="/api/v1/users", tags=["Users"])

DEFAULT_LEAVE_ALLOCATIONS = [("sick", 10), ("casual", 10), ("annual", 15), ("unpaid", 0)]

def to_user_out(u: User) -> UserOut:
    return UserOut(
        id=str(u.id), employeeId=u.employee_id, email=u.email,
        firstName=u.first_name, lastName=u.last_name, department=u.department,
        role=u.role, status=u.status, phone=u.phone,
        deviceEmpCode=u.device_emp_code,
        managerId=str(u.manager_id) if u.manager_id else None,
        probationEndDate=u.probation_end_date.isoformat() if u.probation_end_date else None,
        probationStatus=u.probation_status,
        createdAt=u.created_at.isoformat(),
        lastLogin=u.last_login.isoformat() if u.last_login else None
    )

@router.get("", response_model=list[UserOut])
def list_users(
    role: Optional[str] = None, department: Optional[str] = None,
    status: Optional[str] = None, search: Optional[str] = None,
    limit: int = Query(100, ge=1, le=1000), offset: int = Query(0, ge=0),
    admin: User = Depends(require_permission("users:read")), db: Session = Depends(get_db)
):
    q = db.query(User)
    if admin.role == "Manager": q = q.filter(User.department == admin.department)
    if role and role != "All": q = q.filter(User.role == role)
    if department and department != "All": q = q.filter(User.department == department)
    if status and status != "All": q = q.filter(User.status == status)
    if search:
        q = q.filter((User.first_name.ilike(f"%{search}%")) | (User.email.ilike(f"%{search}%")))
    return [to_user_out(u) for u in q.order_by(User.id).offset(offset).limit(limit).all()]


@router.get("/org-chart")
def organization_chart(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    query = db.query(User).filter(User.status == "Active")
    if user.role == "Manager":
        query = query.filter(User.department == user.department)
    elif user.role == "Employee":
        query = query.filter(User.id == user.id)
    users = query.order_by(User.last_name, User.first_name).all()
    nodes = {item.id: {"id": item.id, "name": f"{item.first_name} {item.last_name}",
                       "role": item.role, "department": item.department, "managerId": item.manager_id,
                       "children": []} for item in users}
    roots = []
    for item in nodes.values():
        if item["managerId"] in nodes:
            nodes[item["managerId"]]["children"].append(item)
        else:
            roots.append(item)
    return roots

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
    db.flush()
    db.add(AuditLog(user_id=current_user.id, user_name=f"{current_user.first_name} {current_user.last_name}", user_role=current_user.role,
                    action="user.created", table_affected="users", details={"targetUserId": user.id, "employeeId": user.employee_id, "role": user.role, "department": user.department}))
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
    old_role = user.role
    old_department = user.department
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
    db.add(AuditLog(user_id=current_user.id, user_name=f"{current_user.first_name} {current_user.last_name}", user_role=current_user.role,
                    action="user.updated", table_affected="users", details={"targetUserId": user.id, "roleChanged": old_role != user.role, "departmentChanged": old_department != user.department}))
    db.commit()
    return to_user_out(user)

@router.put("/{user_id}/toggle-status", response_model=UserOut)
def toggle_status(user_id: int, admin: User = Depends(require_permission("users:manage")), db: Session = Depends(get_db)):
    user = db.query(User).get(user_id)
    if not user:
        raise HTTPException(404, "User not found")
    previous_status = user.status
    user.status = "Inactive" if user.status == "Active" else "Active"
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="user.status_changed", table_affected="users", details={"targetUserId": user.id, "oldStatus": previous_status, "status": user.status}))
    db.commit()
    db.refresh(user)
    return to_user_out(user)


@router.post("/{user_id}/unlock", response_model=UserOut)
def unlock_user(user_id: int, admin: User = Depends(require_permission("users:manage")), db: Session = Depends(get_db)):
    user = db.query(User).get(user_id)
    if not user:
        raise HTTPException(404, "User not found")
    user.failed_login_attempts = 0
    user.locked_until = None
    clear_login_failures_for_email(user.email)
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="user.account_unlocked", table_affected="users", details={"targetUserId": user.id}))
    db.commit()
    db.refresh(user)
    return to_user_out(user)


@router.get("/me/data-export")
def export_my_data(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Return a portable JSON copy of the user's records without file bytes."""
    attendance = db.query(Attendance).filter(Attendance.user_id == user.id).order_by(Attendance.date).all()
    leaves = db.query(LeaveApplication).filter(LeaveApplication.user_id == user.id).order_by(LeaveApplication.start_date).all()
    balances = db.query(LeaveBalance).filter(LeaveBalance.user_id == user.id).all()
    documents = db.query(UserDocument).filter(UserDocument.user_id == user.id).all()
    payload = {
        "profile": {
            "employeeId": user.employee_id, "email": user.email,
            "firstName": user.first_name, "lastName": user.last_name,
            "department": user.department, "role": user.role, "status": user.status,
            "phone": user.phone,
        },
        "attendance": [{"date": row.date.isoformat(), "status": row.status,
                        "checkIn": row.check_in.isoformat() if row.check_in else None,
                        "checkOut": row.check_out.isoformat() if row.check_out else None,
                        "workingHours": row.working_hours, "remarks": row.remarks} for row in attendance],
        "leaveApplications": [{"type": row.leave_type, "startDate": row.start_date.isoformat(),
                                "endDate": row.end_date.isoformat(), "days": float(row.days),
                                "reason": row.reason, "status": row.status} for row in leaves],
        "leaveBalances": [{"type": row.leave_type, "year": row.year,
                           "total": float(row.total), "used": float(row.used),
                           "remaining": float(row.remaining)} for row in balances],
        "documents": [{"id": row.id, "name": row.original_name, "contentType": row.content_type,
                       "sizeBytes": row.size_bytes, "expiresAt": row.expires_at.isoformat() if row.expires_at else None,
                       "createdAt": row.created_at.isoformat() if row.created_at else None} for row in documents],
    }
    db.add(AuditLog(user_id=user.id, user_name=f"{user.first_name} {user.last_name}", user_role=user.role,
                    action="user.data_exported", table_affected="users",
                    details={"sections": list(payload.keys()), "documentBytesIncluded": False}))
    db.commit()
    return payload


@router.post("/me/erasure-request")
def request_erasure(payload: dict, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    existing = db.query(ErasureRequest).filter(ErasureRequest.user_id == user.id,
                                               ErasureRequest.status == "Pending").first()
    if existing:
        return {"id": existing.id, "status": existing.status}
    request = ErasureRequest(user_id=user.id, reason=str(payload.get("reason", "")).strip()[:1000] or None)
    db.add(request)
    db.add(AuditLog(user_id=user.id, user_name=f"{user.first_name} {user.last_name}", user_role=user.role,
                    action="user.erasure_requested", table_affected="erasure_requests", details={"reasonProvided": bool(request.reason)}))
    db.commit(); db.refresh(request)
    return {"id": request.id, "status": request.status}


@router.get("/me/consents")
def get_my_consents(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(UserConsent).filter(UserConsent.user_id == user.id).all()
    return [{"type": row.consent_type, "policyVersion": row.policy_version,
             "granted": row.granted, "grantedAt": row.granted_at.isoformat() if row.granted_at else None}
            for row in rows]


@router.put("/me/consents/{consent_type}")
def update_my_consent(consent_type: str, payload: dict, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    allowed = {"personal_data_processing", "document_storage"}
    if consent_type not in allowed:
        raise HTTPException(400, "Unsupported consent type")
    policy_version = str(payload.get("policyVersion", "1.0"))[:30]
    granted = bool(payload.get("granted", False))
    row = db.query(UserConsent).filter(UserConsent.user_id == user.id, UserConsent.consent_type == consent_type).first()
    if not row:
        row = UserConsent(user_id=user.id, consent_type=consent_type)
        db.add(row)
    row.policy_version = policy_version
    row.granted = granted
    row.granted_at = datetime.utcnow() if granted else None
    db.add(AuditLog(user_id=user.id, user_name=f"{user.first_name} {user.last_name}", user_role=user.role,
                    action="user.consent_updated", table_affected="user_consents",
                    details={"type": consent_type, "policyVersion": policy_version, "granted": granted}))
    db.commit()
    return {"type": consent_type, "policyVersion": policy_version, "granted": granted,
            "grantedAt": row.granted_at.isoformat() if row.granted_at else None}


@router.get("/erasure-requests")
def list_erasure_requests(admin: User = Depends(require_permission("users:manage")), db: Session = Depends(get_db)):
    return [{"id": item.id, "userId": item.user_id, "status": item.status,
             "reason": item.reason, "requestedAt": item.requested_at.isoformat() if item.requested_at else None}
            for item in db.query(ErasureRequest).order_by(ErasureRequest.requested_at.desc()).all()]


@router.post("/erasure-requests/{request_id}/approve")
def approve_erasure(request_id: int, admin: User = Depends(require_permission("users:manage")), db: Session = Depends(get_db)):
    item = db.get(ErasureRequest, request_id)
    if not item or item.status != "Pending":
        raise HTTPException(404, "Pending erasure request not found")
    user = db.get(User, item.user_id)
    if not user:
        raise HTTPException(404, "User not found")
    document_rows = db.query(UserDocument).filter(UserDocument.user_id == user.id).all()
    for document in document_rows:
        path = (STORAGE_ROOT / document.stored_name).resolve()
        if STORAGE_ROOT.resolve() in path.parents and path.exists():
            path.unlink()
    db.query(UserDocument).filter(UserDocument.user_id == user.id).delete(synchronize_session=False)
    db.query(Attendance).filter(Attendance.user_id == user.id).delete(synchronize_session=False)
    db.query(LeaveApplication).filter(LeaveApplication.user_id == user.id).delete(synchronize_session=False)
    db.query(LeaveBalance).filter(LeaveBalance.user_id == user.id).delete(synchronize_session=False)
    db.query(Notification).filter(Notification.user_id == user.id).delete(synchronize_session=False)
    db.query(EmailDelivery).filter(EmailDelivery.user_id == user.id).delete(synchronize_session=False)
    db.query(AuthSession).filter(AuthSession.user_id == user.id).update({AuthSession.revoked_at: datetime.utcnow()})
    user.employee_id = f"ERASED-{user.id}"
    user.email = f"erased-{user.id}@invalid.local"
    user.first_name = "Erased"
    user.last_name = "User"
    user.department = None
    user.phone = None
    user.avatar = None
    user.status = "Erased"
    user.token_version = (user.token_version or 0) + 1
    item.status = "Approved"
    item.reviewed_at = datetime.utcnow()
    item.reviewed_by = admin.id
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="user.erasure_approved", table_affected="users",
                    details={"requestId": request_id, "erasedUserId": user.id}))
    db.commit()
    return {"id": item.id, "status": item.status}


@router.post("/{user_id}/offboard", response_model=UserOut)
def offboard_user(user_id: int, payload: dict, admin: User = Depends(require_permission("users:manage")), db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(404, "User not found")
    if user.id == admin.id:
        raise HTTPException(400, "Administrators cannot offboard their own account")
    user.status = "Inactive"
    user.offboarded_at = datetime.utcnow()
    user.offboarding_reason = str(payload.get("reason", "")).strip()[:500] or None
    user.token_version = (user.token_version or 0) + 1
    db.query(AuthSession).filter(AuthSession.user_id == user.id, AuthSession.revoked_at.is_(None)).update(
        {AuthSession.revoked_at: datetime.utcnow()})
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="user.offboarded", table_affected="users",
                    details={"userId": user.id, "reason": user.offboarding_reason}))
    db.commit(); db.refresh(user)
    return to_user_out(user)


@router.put("/{user_id}/probation")
def update_probation(user_id: int, payload: dict, admin: User = Depends(require_permission("users:manage")), db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(404, "User not found")
    status = str(payload.get("status", user.probation_status))
    if status not in {"Pending", "Confirmed", "Extended", "Failed"}:
        raise HTTPException(400, "Invalid probation status")
    previous_status = user.probation_status
    try:
        user.probation_end_date = date.fromisoformat(payload["endDate"]) if payload.get("endDate") else None
    except (TypeError, ValueError) as exc:
        raise HTTPException(422, "endDate must use YYYY-MM-DD format") from exc
    user.probation_status = status
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="user.probation_updated", table_affected="users",
                    details={"targetUserId": user.id, "oldStatus": previous_status, "status": status,
                             "endDate": user.probation_end_date.isoformat() if user.probation_end_date else None}))
    db.commit()
    return {"userId": user.id, "endDate": user.probation_end_date.isoformat() if user.probation_end_date else None, "status": user.probation_status}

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

    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="user.deleted", table_affected="users", details={"targetUserId": user.id, "employeeId": user.employee_id}))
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
    if admin.role == "Manager" and user.department != admin.department:
        raise HTTPException(403, "You cannot access this employee")
    return to_user_out(user)


@router.post("/{user_id}/reset-password")
def reset_password(user_id: int, admin: User = Depends(require_permission("users:manage")), db: Session = Depends(get_db)):
    user = db.query(User).get(user_id)
    if not user:
        raise HTTPException(404, "User not found")

    reset_token = create_access_token({"sub": str(user.id), "purpose": "reset"})
    user.token_version = (user.token_version or 0) + 1
    get_email_provider().send_password_reset(user.email, reset_token)
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="auth.admin_password_reset_requested", table_affected="users",
                    details={"targetUserId": user.id, "tokenVersion": user.token_version}))
    db.commit()

    return {"message": "Password reset link sent through the configured account-recovery provider"}

@router.post("/{user_id}/change-password")
def change_user_password(user_id: int, payload: PasswordUpdateRequest,
                         admin: User = Depends(require_permission("users:manage")),
                         db: Session = Depends(get_db)):
    """Change another user's password for admins or explicitly authorized managers."""
    user = db.query(User).get(user_id)
    if not user:
        raise HTTPException(404, "User not found")
    user.password_hash = hash_password(payload.newPassword)
    user.token_version = (user.token_version or 0) + 1
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="auth.admin_password_changed", table_affected="users",
                    details={"targetUserId": user.id, "tokenVersion": user.token_version}))
    db.commit()
    return {"message": "Password changed successfully"}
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
            policy = db.query(LeaveType).filter(LeaveType.code == leave_type).first()
            previous = db.query(LeaveBalance).filter(LeaveBalance.user_id == user_id,
                LeaveBalance.leave_type == leave_type, LeaveBalance.year == current_year - 1).first()
            carry = min(float(previous.total - previous.used), float(policy.carry_forward_limit if policy else 0)) if previous else 0
            db.add(LeaveBalance(
                user_id=user_id, leave_type=leave_type,
                total=total + carry, used=0, year=current_year, carried_forward=carry
            ))
            created += 1

    db.commit()

    if created == 0:
        return {"message": "Leave balances already initialized for this year"}
    return {"message": f"Initialized {created} leave balance(s) for {current_year}"}


@router.put("/{user_id}/manager", response_model=UserOut)
def assign_manager(user_id: int, payload: ManagerAssignment, admin: User = Depends(require_permission("users:manage")), db: Session = Depends(get_db)):
    user = db.query(User).get(user_id)
    if not user:
        raise HTTPException(404, "User not found")
    if payload.managerId == user_id:
        raise HTTPException(400, "A user cannot manage themselves")
    previous_manager_id = user.manager_id
    if payload.managerId is None:
        user.manager_id = None
    else:
        manager = db.query(User).get(payload.managerId)
        if not manager or manager.role != "Manager" or manager.status != "Active":
            raise HTTPException(400, "managerId must reference an active manager")
        if manager.department != user.department:
            raise HTTPException(400, "Manager and employee must be in the same department")
        user.manager_id = manager.id
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="user.manager_assigned", table_affected="users",
                    details={"targetUserId": user.id, "oldManagerId": previous_manager_id, "managerId": user.manager_id}))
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
