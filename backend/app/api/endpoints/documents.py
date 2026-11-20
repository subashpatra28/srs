import os
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, Query
from datetime import date
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.permissions import require_permission
from app.models.user import User
from app.models.user_document import UserDocument
from app.models.audit import AuditLog
from app.services.malware_scanner import MalwareScanError, scan_file

router = APIRouter(prefix="/api/v1/users", tags=["Profile documents"])
MAX_DOCUMENT_BYTES = int(os.getenv("PROFILE_DOCUMENT_MAX_BYTES", str(10 * 1024 * 1024)))
ALLOWED_DOCUMENT_TYPES = {"application/pdf", "image/jpeg", "image/png"}
STORAGE_ROOT = Path(os.getenv("PROFILE_DOCUMENTS_DIR", "storage/profile-documents"))
MAGIC_BYTES = {
    "application/pdf": ((b"%PDF-",),),
    "image/jpeg": ((b"\xff\xd8\xff",),),
    "image/png": ((b"\x89PNG\r\n\x1a\n",),),
}


def _matches_file_signature(content_type: str, content: bytes) -> bool:
    signatures = MAGIC_BYTES.get(content_type, ())
    return any(content.startswith(signature) for group in signatures for signature in group)


def _can_access(requester: User, owner_id: int) -> bool:
    return requester.id == owner_id or requester.role == "Admin"


@router.get("/documents/expiring")
def list_expiring_documents(days: int = Query(30, ge=0, le=365), manager: User = Depends(require_permission("users:read")), db: Session = Depends(get_db)):
    today = date.today()
    end_date = date.fromordinal(today.toordinal() + days)
    query = db.query(UserDocument, User).join(User, User.id == UserDocument.user_id).filter(
        UserDocument.expires_at.isnot(None), UserDocument.expires_at <= end_date, UserDocument.expires_at >= today)
    if manager.role == "Manager":
        query = query.filter(User.department == manager.department)
    return [{"id": item.id, "userId": user.id, "employeeId": user.employee_id,
             "documentName": item.original_name, "expiresAt": item.expires_at.isoformat()}
            for item, user in query.order_by(UserDocument.expires_at, User.employee_id).all()]


@router.get("/{user_id}/documents")
def list_documents(user_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not _can_access(user, user_id):
        raise HTTPException(403, "You cannot access these documents")
    return [
        {"id": item.id, "name": item.original_name, "contentType": item.content_type,
         "sizeBytes": item.size_bytes, "createdAt": item.created_at.isoformat() if item.created_at else None,
         "expiresAt": item.expires_at.isoformat() if item.expires_at else None}
        for item in db.query(UserDocument).filter(UserDocument.user_id == user_id).order_by(UserDocument.created_at.desc()).all()
    ]


@router.post("/{user_id}/documents")
async def upload_document(user_id: int, file: UploadFile = File(...), expiryDate: str | None = Form(None), user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not _can_access(user, user_id):
        raise HTTPException(403, "You cannot upload documents for this user")
    if file.content_type not in ALLOWED_DOCUMENT_TYPES:
        raise HTTPException(415, "Only PDF, JPEG, and PNG documents are supported")
    content = await file.read(MAX_DOCUMENT_BYTES + 1)
    if len(content) > MAX_DOCUMENT_BYTES:
        raise HTTPException(413, "Document exceeds the configured size limit")
    if not _matches_file_signature(file.content_type, content):
        raise HTTPException(415, "Uploaded content does not match its declared file type")
    expires_at = None
    if expiryDate:
        try:
            expires_at = date.fromisoformat(expiryDate)
        except ValueError as exc:
            raise HTTPException(422, "expiryDate must use YYYY-MM-DD format") from exc
    storage_root = STORAGE_ROOT.resolve()
    storage_root.mkdir(parents=True, exist_ok=True)
    original_name = Path(file.filename or "document").name
    stored_name = f"{uuid4().hex}{Path(original_name).suffix.lower()}"
    target = (storage_root / stored_name).resolve()
    if storage_root not in target.parents:
        raise HTTPException(400, "Invalid document storage path")
    target.write_bytes(content)
    try:
        scan_file(target)
    except MalwareScanError as exc:
        target.unlink(missing_ok=True)
        raise HTTPException(422, "Document failed malware scanning") from exc
    item = UserDocument(user_id=user_id, original_name=original_name, stored_name=stored_name,
                        content_type=file.content_type, size_bytes=len(content), expires_at=expires_at)
    try:
        db.add(item)
        db.commit()
    except Exception:
        db.rollback()
        target.unlink(missing_ok=True)
        raise
    db.refresh(item)
    return {"id": item.id, "name": item.original_name, "sizeBytes": item.size_bytes,
            "expiresAt": item.expires_at.isoformat() if item.expires_at else None}


@router.get("/{user_id}/documents/{document_id}/download")
def download_document(user_id: int, document_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not _can_access(user, user_id):
        raise HTTPException(403, "You cannot access these documents")
    item = db.query(UserDocument).filter(UserDocument.id == document_id, UserDocument.user_id == user_id).first()
    if not item:
        raise HTTPException(404, "Document not found")
    target = STORAGE_ROOT.resolve() / item.stored_name
    if not target.is_file():
        raise HTTPException(404, "Document storage object not found")
    db.add(AuditLog(user_id=user.id, user_name=f"{user.first_name} {user.last_name}", user_role=user.role,
                    action="document.downloaded", table_affected="user_documents",
                    details={"documentId": document_id, "ownerId": user_id}))
    db.commit()
    return FileResponse(target, media_type=item.content_type, filename=item.original_name)


@router.delete("/{user_id}/documents/{document_id}")
def delete_document(user_id: int, document_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not _can_access(user, user_id):
        raise HTTPException(403, "You cannot delete these documents")
    item = db.query(UserDocument).filter(UserDocument.id == document_id, UserDocument.user_id == user_id).first()
    if not item:
        raise HTTPException(404, "Document not found")
    target = STORAGE_ROOT / item.stored_name
    if target.is_file():
        target.unlink()
    db.delete(item)
    db.commit()
    return {"message": "Document deleted"}
