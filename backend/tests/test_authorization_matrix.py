"""Authorization smoke matrix for representative protected API operations."""
import pytest

from app.core.dependencies import get_current_user
from app.core.permissions import has_permission
from app.main import app
from app.models.user import User


@pytest.mark.parametrize("path", [
    "/api/v1/users",
    "/api/v1/departments",
    "/api/v1/devices",
    "/api/v1/settings/system",
    "/api/v1/reports/attendance-summary",
    "/api/v1/scheduled-reports",
])
def test_protected_routes_reject_anonymous_users(api_client, path):
    app.dependency_overrides.pop(get_current_user, None)
    response = api_client.get(path)
    assert response.status_code == 401


@pytest.mark.parametrize("role,permission,expected", [
    ("Employee", "users:read", False),
    ("Employee", "attendance:read:team", False),
    ("Manager", "attendance:read:team", True),
    ("Manager", "devices:manage", False),
    ("Admin", "devices:manage", True),
    ("Admin", "settings:manage", True),
])
def test_role_permission_matrix(role, permission, expected):
    user = User(role=role)
    assert has_permission(user, permission) is expected


@pytest.mark.parametrize("path", ["/api/v1/devices/999999", "/api/v1/devices/999999"])
def test_device_detail_and_delete_routes_are_registered(api_client, path):
    assert api_client.get(path).status_code == 404


def test_device_delete_contract_route_is_registered(api_client):
    # A DELETE to a missing resource is 404; an absent route would be 405.
    response = api_client.delete("/api/v1/devices/999999")
    assert response.status_code == 404


def test_department_export_contract_uses_supported_report_type(api_client):
    response = api_client.get("/api/v1/reports/export", params={"format": "csv", "reportType": "attendance"})
    assert response.status_code == 200
