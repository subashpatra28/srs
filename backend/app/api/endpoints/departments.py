# app/api/endpoints/departments.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from app.core.database import get_db
from app.core.permissions import require_permission
from app.models.department import Department
from app.models.user import User
from app.models.audit import AuditLog

router = APIRouter(prefix="/api/v1/departments", tags=["Departments"])


class DepartmentPayload(BaseModel):
    name: str

@router.get("")
def list_departments(current_user: User = Depends(require_permission("departments:read")), db: Session = Depends(get_db)):
    departments = db.query(Department).order_by(Department.name).all()
    return [{"id": d.id, "name": d.name} for d in departments]


@router.post("")
def create_department(payload: DepartmentPayload, admin: User = Depends(require_permission("departments:manage")), db: Session = Depends(get_db)):
    name = payload.name.strip()
    if not name:
        raise HTTPException(422, "Department name is required")
    if db.query(Department).filter(Department.name.ilike(name)).first():
        raise HTTPException(409, "Department already exists")
    department = Department(name=name)
    db.add(department)
    db.flush()
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="department.created", table_affected="departments", details={"departmentId": department.id, "name": name}))
    db.commit()
    db.refresh(department)
    return {"id": department.id, "name": department.name}


@router.put("/{department_id}")
def update_department(department_id: int, payload: DepartmentPayload, admin: User = Depends(require_permission("departments:manage")), db: Session = Depends(get_db)):
    department = db.query(Department).get(department_id)
    if not department:
        raise HTTPException(404, "Department not found")
    name = payload.name.strip()
    if not name:
        raise HTTPException(422, "Department name is required")
    if db.query(Department).filter(Department.name.ilike(name), Department.id != department_id).first():
        raise HTTPException(409, "Department already exists")
    previous_name = department.name
    department.name = name
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="department.updated", table_affected="departments", details={"departmentId": department.id, "oldName": previous_name, "name": name}))
    db.commit()
    return {"id": department.id, "name": department.name}


@router.delete("/{department_id}")
def delete_department(department_id: int, admin: User = Depends(require_permission("departments:manage")), db: Session = Depends(get_db)):
    department = db.query(Department).get(department_id)
    if not department:
        raise HTTPException(404, "Department not found")
    if db.query(User).filter(User.department == department.name).first():
        raise HTTPException(409, "Department is assigned to users and cannot be deleted")
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="department.deleted", table_affected="departments", details={"departmentId": department.id, "name": department.name}))
    db.delete(department)
    db.commit()
    return {"message": "Department deleted"}
