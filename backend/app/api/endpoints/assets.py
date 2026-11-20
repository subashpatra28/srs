from datetime import date
import csv
import io
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.core.database import get_db
from app.core.permissions import require_permission
from app.models.asset import Asset
from app.models.audit import AuditLog
from app.models.user import User

router = APIRouter(prefix="/api/v1/assets", tags=["Assets"])


def _out(item: Asset) -> dict:
    return {"id": item.id, "assetTag": item.asset_tag, "name": item.name, "category": item.category,
            "status": item.status, "assignedTo": item.assigned_to, "assignedAt": item.assigned_at.isoformat() if item.assigned_at else None,
            "returnedAt": item.returned_at.isoformat() if item.returned_at else None, "notes": item.notes}


def _visible_asset_query(manager: User, db: Session):
    query = db.query(Asset)
    if manager.role == "Manager":
        query = query.outerjoin(User, Asset.assigned_to == User.id).filter(
            or_(Asset.assigned_to.is_(None), User.department == manager.department))
    return query


@router.get("")
def list_assets(status: str | None = Query(None, max_length=20), category: str | None = Query(None, max_length=50),
                search: str | None = Query(None, max_length=80), _: User = Depends(require_permission("users:read")), db: Session = Depends(get_db)):
    query = _visible_asset_query(_, db)
    if status:
        query = query.filter(Asset.status == status)
    if category:
        query = query.filter(Asset.category == category)
    if search:
        query = query.filter((Asset.asset_tag.ilike(f"%{search}%")) | (Asset.name.ilike(f"%{search}%")))
    return [_out(item) for item in query.order_by(Asset.asset_tag).all()]


@router.post("")
def create_asset(payload: dict, admin: User = Depends(require_permission("users:manage")), db: Session = Depends(get_db)):
    tag = str(payload.get("assetTag", "")).strip()[:80]
    name = str(payload.get("name", "")).strip()[:120]
    if not tag or not name:
        raise HTTPException(422, "assetTag and name are required")
    if db.query(Asset).filter(Asset.asset_tag == tag).first():
        raise HTTPException(409, "Asset tag already exists")
    item = Asset(asset_tag=tag, name=name, category=str(payload.get("category", "General"))[:50], notes=str(payload.get("notes", ""))[:2000] or None)
    db.add(item); db.flush()
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="asset.created", table_affected="assets", details={"assetId": item.id, "assetTag": tag}))
    db.commit(); db.refresh(item)
    return _out(item)


@router.get("/summary")
def asset_summary(_: User = Depends(require_permission("users:read")), db: Session = Depends(get_db)):
    rows = _visible_asset_query(_, db).with_entities(Asset.status, Asset.category).all()
    by_status: dict[str, int] = {}
    by_category: dict[str, int] = {}
    for status, category in rows:
        by_status[status] = by_status.get(status, 0) + 1
        by_category[category] = by_category.get(category, 0) + 1
    return {"total": len(rows), "byStatus": by_status, "byCategory": by_category}


@router.get("/export")
def export_assets(admin: User = Depends(require_permission("reports:read")), db: Session = Depends(get_db)):
    output = io.StringIO(); writer = csv.writer(output)
    writer.writerow(["asset_tag", "name", "category", "status", "assigned_employee_id", "assigned_at", "returned_at"])
    query = db.query(Asset, User).outerjoin(User, Asset.assigned_to == User.id)
    if admin.role == "Manager":
        query = query.filter(or_(Asset.assigned_to.is_(None), User.department == admin.department))
    rows = query.order_by(Asset.asset_tag).all()
    for item, user in rows:
        writer.writerow([item.asset_tag, item.name, item.category, item.status, user.employee_id if user else "", item.assigned_at or "", item.returned_at or ""])
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="asset.exported", table_affected="assets", details={"format": "csv", "count": len(rows)}))
    db.commit(); output.seek(0)
    return StreamingResponse(iter([output.getvalue()]), media_type="text/csv", headers={"Content-Disposition": "attachment; filename=assets.csv"})


@router.post("/{asset_id}/assign/{user_id}")
def assign_asset(asset_id: int, user_id: int, admin: User = Depends(require_permission("users:manage")), db: Session = Depends(get_db)):
    item = db.get(Asset, asset_id); user = db.get(User, user_id)
    if not item or not user:
        raise HTTPException(404, "Asset or user not found")
    if item.status != "Available":
        raise HTTPException(409, "Asset is not available")
    item.status = "Assigned"; item.assigned_to = user.id; item.assigned_at = date.today(); item.returned_at = None
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="asset.assigned", table_affected="assets", details={"assetId": item.id, "userId": user.id}))
    db.commit(); db.refresh(item)
    return _out(item)


@router.post("/{asset_id}/return")
def return_asset(asset_id: int, admin: User = Depends(require_permission("users:manage")), db: Session = Depends(get_db)):
    item = db.get(Asset, asset_id)
    if not item:
        raise HTTPException(404, "Asset not found")
    if item.status != "Assigned":
        raise HTTPException(409, "Asset is not assigned")
    previous_user = item.assigned_to
    item.status = "Available"; item.assigned_to = None; item.returned_at = date.today()
    db.add(AuditLog(user_id=admin.id, user_name=f"{admin.first_name} {admin.last_name}", user_role=admin.role,
                    action="asset.returned", table_affected="assets", details={"assetId": item.id, "userId": previous_user}))
    db.commit(); db.refresh(item)
    return _out(item)
