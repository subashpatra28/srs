from app.models.audit import AuditLog
from app.models.user import User
from app.api.endpoints import documents
from app.models.leave import LeaveApplication, LeaveBalance
from datetime import date, timedelta
from app.core.security import create_access_token


def test_health_uses_the_disposable_database(api_client):
    response = api_client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "ok"}
    assert response.headers["X-Content-Type-Options"] == "nosniff"
    assert response.headers["X-Request-ID"]


def test_metrics_endpoint_exposes_prometheus_counters(api_client):
    api_client.get("/api/health")
    response = api_client.get("/api/metrics")

    assert response.status_code == 200
    assert "srs_http_requests_total" in response.text
    assert 'path="/api/health"' in response.text
    assert "srs_http_latency_ms_total" in response.text


def test_notification_preferences_are_created_and_updated(api_client):
    initial = api_client.get("/api/v1/notifications/preferences")
    assert initial.status_code == 200
    assert initial.json() == {
        "leaveEnabled": True,
        "attendanceEnabled": True,
        "systemEnabled": True,
    }

    updated = api_client.put(
        "/api/v1/notifications/preferences",
        json={
            "leaveEnabled": False,
            "attendanceEnabled": True,
            "systemEnabled": False,
        },
    )
    assert updated.status_code == 200
    assert updated.json() == {
        "leaveEnabled": False,
        "attendanceEnabled": True,
        "systemEnabled": False,
    }

    persisted = api_client.get("/api/v1/notifications/preferences")
    assert persisted.json() == updated.json()


def test_logout_increments_user_token_version(api_client, test_database):
    user = test_database.query(User).one()
    assert user.token_version == 0

    response = api_client.post("/api/v1/auth/logout")

    assert response.status_code == 200
    test_database.refresh(user)
    assert user.token_version == 1
    audit = test_database.query(AuditLog).one()
    assert audit.action == "auth.logout"


def test_report_export_supports_csv_xlsx_and_pdf(api_client):
    for file_format, content_type in (
        ("csv", "text/csv; charset=utf-8"),
        ("xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"),
        ("pdf", "application/pdf"),
    ):
        response = api_client.get(f"/api/v1/reports/export?format={file_format}")
        assert response.status_code == 200
        assert response.headers["content-type"] == content_type
        assert response.content
        assert file_format in response.headers["content-disposition"]


def test_payroll_export_uses_payroll_columns(api_client):
    response = api_client.get("/api/v1/reports/export?reportType=payroll&format=csv")

    assert response.status_code == 200
    assert "employeeId" in response.text
    assert "employeeName" in response.text
    assert "workingHours" in response.text


def test_report_export_rejects_unknown_format(api_client):
    response = api_client.get("/api/v1/reports/export?format=xml")

    assert response.status_code == 400


def test_dashboard_report_queries_return_real_shapes(api_client):
    attendance = api_client.get("/api/v1/reports/attendance-chart?timeRange=month")
    leave = api_client.get("/api/v1/reports/leave-chart?timeRange=month")
    employees = api_client.get("/api/v1/reports/employee-report")

    assert attendance.status_code == 200 and isinstance(attendance.json(), list)
    assert leave.status_code == 200 and isinstance(leave.json(), list)
    assert employees.status_code == 200 and employees.json()[0]["employeeId"] == "EMP-001"


def test_scheduled_report_crud_validates_configuration(api_client):
    payload = {"reportType": "attendance", "frequency": "weekly", "format": "xlsx", "recipientEmail": "reports@example.com", "enabled": True}
    created = api_client.post("/api/v1/scheduled-reports", json=payload)
    assert created.status_code == 200
    report_id = created.json()["id"]
    assert api_client.get("/api/v1/scheduled-reports").json()[0]["format"] == "xlsx"

    invalid = api_client.post("/api/v1/scheduled-reports", json={**payload, "frequency": "hourly"})
    assert invalid.status_code == 422
    updated = api_client.put(f"/api/v1/scheduled-reports/{report_id}", json={**payload, "enabled": False})
    assert updated.status_code == 200 and updated.json()["enabled"] is False
    deleted = api_client.delete(f"/api/v1/scheduled-reports/{report_id}")
    assert deleted.status_code == 200


def test_profile_document_upload_download_and_delete(api_client, monkeypatch, tmp_path):
    monkeypatch.setattr(documents, "STORAGE_ROOT", tmp_path)
    upload = api_client.post(
        "/api/v1/users/1/documents",
        files={"file": ("identity.pdf", b"%PDF-test", "application/pdf")},
    )
    assert upload.status_code == 200
    document_id = upload.json()["id"]

    listed = api_client.get("/api/v1/users/1/documents")
    assert listed.status_code == 200
    assert listed.json()[0]["name"] == "identity.pdf"

    downloaded = api_client.get(f"/api/v1/users/1/documents/{document_id}/download")
    assert downloaded.status_code == 200
    assert downloaded.content == b"%PDF-test"

    deleted = api_client.delete(f"/api/v1/users/1/documents/{document_id}")
    assert deleted.status_code == 200
    assert api_client.get("/api/v1/users/1/documents").json() == []


def test_profile_document_rejects_unsupported_type(api_client):
    response = api_client.post(
        "/api/v1/users/1/documents",
        files={"file": ("script.js", b"alert(1)", "application/javascript")},
    )
    assert response.status_code == 415


def test_leave_apply_approve_consumes_balance_and_rejects_duplicate_decision(api_client, test_database):
    start = date.today() + timedelta(days=2)
    response = api_client.post("/api/v1/leaves", json={
        "type": "annual", "startDate": start.isoformat(), "endDate": start.isoformat(),
        "reason": "Personal appointment", "duration": "half_day",
    })
    assert response.status_code == 200
    leave_id = response.json()["id"]
    assert response.json()["days"] == 0.5

    approved = api_client.post(f"/api/v1/leaves/{leave_id}/approve")
    assert approved.status_code == 200
    balance = test_database.query(LeaveBalance).filter(LeaveBalance.leave_type == "annual").one()
    assert float(balance.used) == 0.5

    duplicate = api_client.post(f"/api/v1/leaves/{leave_id}/approve")
    assert duplicate.status_code == 400
    assert test_database.query(LeaveApplication).one().status == "Approved"


def test_refresh_token_rotates_and_rejects_reuse(api_client, test_database):
    refresh = create_access_token({"sub": "1", "purpose": "refresh", "tokenVersion": 0})

    rotated = api_client.post("/api/v1/auth/refresh", json={"refreshToken": refresh})

    assert rotated.status_code == 200
    assert rotated.json()["refreshToken"] != refresh
    reused = api_client.post("/api/v1/auth/refresh", json={"refreshToken": refresh})
    assert reused.status_code == 401
    assert test_database.query(User).one().token_version == 1

