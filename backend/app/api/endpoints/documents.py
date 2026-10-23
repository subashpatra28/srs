import os
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.models.user_document import UserDocument

router = APIRouter(prefix="/api/v1/users", tags=["Profile documents"])
MAX_DOCUMENT_BYTES = int(os.getenv("PROFILE_DOCUMENT_MAX_BYTES", str(10 * 1024 * 1024)))
ALLOWED_DOCUMENT_TYPES = {"application/pdf", "image/jpeg", "image/png"}
STORAGE_ROOT = Path(os.getenv("PROFILE_DOCUMENTS_DIR", "storage/profile-documents"))


def _can_access(requester: User, owner_id: int) -> bool:
    return requester.id == owner_id or requester.role == "Admin"


@router.get("/{user_id}/documents")
def list_documents(user_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not _can_access(user, user_id):
        raise HTTPException(403, "You cannot access these documents")
    return [
        {"id": item.id, "name": item.original_name, "contentType": item.content_type,
         "sizeBytes": item.size_bytes, "createdAt": item.created_at.isoformat() if item.created_at else None}
        for item in db.query(UserDocument).filter(UserDocument.user_id == user_id).order_by(UserDocument.created_at.desc()).all()
    ]


@router.post("/{user_id}/documents")
async def upload_document(user_id: int, file: UploadFile = File(...), user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not _can_access(user, user_id):
        raise HTTPException(403, "You cannot upload documents for this user")
    if file.content_type not in ALLOWED_DOCUMENT_TYPES:
        raise HTTPException(415, "Only PDF, JPEG, and PNG documents are supported")
    content = await file.read(MAX_DOCUMENT_BYTES + 1)
    if len(content) > MAX_DOCUMENT_BYTES:
        raise HTTPException(413, "Document exceeds the configured size limit")
    STORAGE_ROOT.mkdir(parents=True, exist_ok=True)
    original_name = Path(file.filename or "document").name
    stored_name = f"{uuid4().hex}{Path(original_name).suffix.lower()}"
    (STORAGE_ROOT / stored_name).write_bytes(content)
    item = UserDocument(user_id=user_id, original_name=original_name, stored_name=stored_name,
                        content_type=file.content_type, size_bytes=len(content))
    db.add(item)
    db.commit()
    db.refresh(item)
    return {"id": item.id, "name": item.original_name, "sizeBytes": item.size_bytes}


@router.get("/{user_id}/documents/{document_id}/download")
def download_document(user_id: int, document_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not _can_access(user, user_id):
        raise HTTPException(403, "You cannot access these documents")
    item = db.query(UserDocument).filter(UserDocument.id == document_id, UserDocument.user_id == user_id).first()
    if not item:
        raise HTTPException(404, "Document not found")
    target = STORAGE_ROOT / item.stored_name
    if not target.is_file():
        raise HTTPException(404, "Document storage object not found")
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
