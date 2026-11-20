from collections.abc import Callable
from fastapi import Depends, HTTPException
from app.core.dependencies import get_current_user
from app.models.user import User


ROLE_PERMISSIONS: dict[str, set[str]] = {
    "Admin": {
        "users:read", "users:manage", "departments:read", "departments:manage",
        "devices:manage", "reports:read", "settings:manage", "attendance:manage",
        "attendance:read:team", "attendance:correct", "leave:approve",
    },
    "Manager": {
        "departments:read", "reports:read", "users:read", "attendance:read", "attendance:read:team", "attendance:correct", "leave:approve",
    },
    "Employee": {
        "attendance:read:self", "leave:request", "notifications:manage:self",
    },
}


def has_permission(user: User, permission: str) -> bool:
    return permission in ROLE_PERMISSIONS.get(user.role, set())


def require_permission(permission: str) -> Callable:
    def dependency(user: User = Depends(get_current_user)) -> User:
        if not has_permission(user, permission):
            raise HTTPException(403, f"Permission required: {permission}")
        return user
    return dependency
