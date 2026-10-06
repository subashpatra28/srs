# app/api/endpoints/departments.py
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.department import Department
from app.models.user import User

router = APIRouter(prefix="/api/v1/departments", tags=["Departments"])

@router.get("")
def list_departments(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    departments = db.query(Department).order_by(Department.name).all()
    return [{"id": d.id, "name": d.name} for d in departments]