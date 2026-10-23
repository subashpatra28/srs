from fastapi import APIRouter, Depends
from app.core.dependencies import get_current_user
from app.core.permissions import ROLE_PERMISSIONS
from app.models.user import User

router = APIRouter(prefix="/api/v1/permissions", tags=["Permissions"])


@router.get("/me")
def my_permissions(user: User = Depends(get_current_user)):
    return {"role": user.role, "permissions": sorted(ROLE_PERMISSIONS.get(user.role, set()))}
