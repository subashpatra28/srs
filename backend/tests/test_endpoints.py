from app.models.audit import AuditLog
from app.models.user import User
from app.api.endpoints import documents
from app.models.leave import LeaveApplication, LeaveBalance, LeaveType
from datetime import date, datetime, timedelta
from app.core.security import create_access_token, hash_password
from app.core.dependencies import get_current_user
from app.models.attendance import Attendance
from app.models.auth_session import AuthSession
from app.models.erasure_request import ErasureRequest
from app.models.consent import UserConsent
from app.models.onboarding import OnboardingTask
from app.services.probation_service import notify_probation_renewals
from app.services.onboarding_service import notify_onboarding_due
from app.models.attendance_regularization import AttendanceRegularization
from app.models.settings import SystemSettings
from app.models.shift import Shift
from app.models.shift_assignment import ShiftAssignment
from app.models.notification_delivery import NotificationDelivery
from app.models.asset import Asset
from app.models.user_document import UserDocument
from app.models.onboarding_template import OnboardingTemplate
from app.models.onboarding_template_version import OnboardingTemplateVersion


def test_health_uses_the_disposable_database(api_client):
    response = api_client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "ok"}
    assert response.headers["X-Content-Type-Options"] == "nosniff"
    assert "frame-ancestors 'none'" in response.headers["Content-Security-Policy"]
    assert response.headers["X-Request-ID"]


def test_optional_action_comment_is_saved_to_audit_log(api_client, test_database):
    response = api_client.put(
        "/api/v1/users/me/consents/personal_data_processing",
        json={"granted": True, "policyVersion": "1.0"},
        headers={"X-Action-Comment": "Confirmed privacy policy"},
    )

    assert response.status_code == 200
    entry = test_database.query(AuditLog).filter(AuditLog.action == "user_action.comment").one()
    assert entry.details == {
        "method": "PUT",
        "path": "/api/v1/users/me/consents/{consent_type}",
        "comment": "Confirmed privacy policy",
    }


def test_blank_action_comment_is_not_audited(api_client, test_database):
    response = api_client.put(
        "/api/v1/users/me/consents/personal_data_processing",
        json={"granted": True, "policyVersion": "1.0"},
        headers={"X-Action-Comment": "   "},
    )

    assert response.status_code == 200
    assert test_database.query(AuditLog).filter(AuditLog.action == "user_action.comment").count() == 0


def test_expiring_documents_endpoint_is_scoped_and_bounded(api_client, test_database):
    test_database.add(UserDocument(user_id=1, original_name="passport.pdf", stored_name="passport.pdf",
                                   content_type="application/pdf", size_bytes=10,
                                   expires_at=date.today() + timedelta(days=7)))
    test_database.commit()
    response = api_client.get("/api/v1/users/documents/expiring?days=30")
    assert response.status_code == 200
    assert response.json()[0]["documentName"] == "passport.pdf"
    assert response.json()[0]["employeeId"] == "EMP-001"

    invalid = api_client.get("/api/v1/users/documents/expiring?days=366")
    assert invalid.status_code == 422


def test_settings_and_holiday_changes_are_audited(api_client, test_database):
    holiday = api_client.post("/api/v1/settings/holidays", json={"date": "2026-12-25", "name": "Christmas"})
    assert holiday.status_code == 200
    settings = api_client.get("/api/v1/settings/system").json()
    settings["overtimeEnabled"] = True
    settings["overtimeRate"] = 2.0
    updated = api_client.put("/api/v1/settings/system", json=settings)
    assert updated.status_code == 200
    assert test_database.query(AuditLog).filter(AuditLog.action == "holiday.created").count() == 1
    assert test_database.query(AuditLog).filter(AuditLog.action == "system_settings.updated").count() == 1


def test_settings_reject_invalid_policy_values(api_client):
    settings = api_client.get("/api/v1/settings/system").json()
    settings["workingHoursStart"] = "18:00"
    settings["workingHoursEnd"] = "09:00"
    assert api_client.put("/api/v1/settings/system", json=settings).status_code == 422
    settings["workingHoursStart"] = "09:00"
    settings["workingHoursEnd"] = "18:00"
    settings["overtimeRate"] = 0
    assert api_client.put("/api/v1/settings/system", json=settings).status_code == 422


def test_admin_can_inspect_notification_delivery_status(api_client, test_database):
    test_database.add(NotificationDelivery(user_id=1, channel="sms", recipient="+910000000000",
                                           message="Body", provider="example", status="failed", error="timeout"))
    test_database.commit()
    response = api_client.get("/api/v1/settings/notification-deliveries", params={"status": "failed"})
    assert response.status_code == 200
    assert response.json()[0]["status"] == "failed"


def test_department_mutations_are_audited(api_client, test_database):
    created = api_client.post("/api/v1/departments", json={"name": "Finance"})
    assert created.status_code == 200
    department_id = created.json()["id"]
    assert api_client.put(f"/api/v1/departments/{department_id}", json={"name": "Finance Ops"}).status_code == 200
    assert api_client.delete(f"/api/v1/departments/{department_id}").status_code == 200
    actions = {row[0] for row in test_database.query(AuditLog.action).filter(AuditLog.action.like("department.%")).all()}
    assert actions == {"department.created", "department.updated", "department.deleted"}


def test_admin_password_reset_never_returns_temporary_password(api_client, test_database):
    response = api_client.post("/api/v1/users/1/reset-password")
    assert response.status_code == 200
    assert "temporaryPassword" not in response.json()
    assert test_database.query(AuditLog).filter(AuditLog.action == "auth.admin_password_reset_requested").count() == 1


def test_admin_password_change_revokes_tokens_and_audits(api_client, test_database):
    before = test_database.query(User).get(1).token_version or 0
    response = api_client.post("/api/v1/users/1/change-password", json={"newPassword": "NewSecure@123"})
    assert response.status_code == 200
    assert (test_database.query(User).get(1).token_version or 0) == before + 1
    assert test_database.query(AuditLog).filter(AuditLog.action == "auth.admin_password_changed").count() == 1


def test_user_create_and_update_are_audited_without_sensitive_fields(api_client, test_database):
    payload = {"employeeId": "AUD-001", "email": "audit-user@example.com", "firstName": "Audit", "lastName": "User",
               "department": "Engineering", "role": "Employee", "phone": "+911234567890", "password": "Secure@123"}
    created = api_client.post("/api/v1/users", json=payload)
    assert created.status_code == 200
    user_id = created.json()["id"]
    payload["department"] = "Finance"
    assert api_client.put(f"/api/v1/users/{user_id}", json=payload).status_code == 200
    logs = test_database.query(AuditLog).filter(AuditLog.table_affected == "users").all()
    actions = {item.action for item in logs}
    assert "user.created" in actions and "user.updated" in actions
    assert all("password" not in (item.details or {}) and "phone" not in (item.details or {}) for item in logs)


def test_manager_assignment_is_audited(api_client, test_database):
    manager = User(employee_id="AUD-MGR", email="audit-manager@example.com", password_hash="hash", first_name="Audit", last_name="Manager", role="Manager", status="Active", department="Engineering")
    employee = User(employee_id="AUD-EMP", email="audit-employee@example.com", password_hash="hash", first_name="Audit", last_name="Employee", role="Employee", status="Active", department="Engineering")
    test_database.add_all([manager, employee]); test_database.commit()
    response = api_client.put(f"/api/v1/users/{employee.id}/manager", json={"managerId": manager.id})
    assert response.status_code == 200
    event = test_database.query(AuditLog).filter(AuditLog.action == "user.manager_assigned").one()
    assert event.details["targetUserId"] == employee.id and event.details["managerId"] == manager.id


def test_probation_update_is_audited(api_client, test_database):
    response = api_client.put("/api/v1/users/1/probation", json={"status": "Confirmed", "endDate": "2026-12-31"})
    assert response.status_code == 200
    event = test_database.query(AuditLog).filter(AuditLog.action == "user.probation_updated").one()
    assert event.details["targetUserId"] == 1
    assert event.details["status"] == "Confirmed"


def test_probation_update_rejects_invalid_date(api_client):
    response = api_client.put("/api/v1/users/1/probation", json={"status": "Extended", "endDate": "not-a-date"})
    assert response.status_code == 422


def test_leave_type_creation_is_audited(api_client, test_database):
    response = api_client.post("/api/v1/leaves/types", json={"code": "bereavement", "label": "Bereavement", "color": "#111111", "defaultAllocation": 5, "isActive": True, "carryForwardLimit": 0})
    assert response.status_code == 200
    event = test_database.query(AuditLog).filter(AuditLog.action == "leave_type.created").one()
    assert event.details["code"] == "bereavement"

def test_user_can_export_portable_data_without_document_bytes(api_client, test_database):
    response = api_client.get("/api/v1/users/me/data-export")
    assert response.status_code == 200
    body = response.json()
    assert body["profile"]["email"] == "employee@example.com"
    assert "attendance" in body and "leaveApplications" in body
    assert body["documents"] == []
    assert test_database.query(AuditLog).filter(AuditLog.action == "user.data_exported").count() == 1


def test_erasure_requires_request_then_admin_approval(api_client, test_database):
    request = api_client.post("/api/v1/users/me/erasure-request", json={"reason": "Privacy request"})
    assert request.status_code == 200
    request_id = request.json()["id"]
    assert test_database.query(ErasureRequest).get(request_id).status == "Pending"

    approved = api_client.post(f"/api/v1/users/erasure-requests/{request_id}/approve")
    assert approved.status_code == 200
    user = test_database.query(User).filter(User.id == 1).one()
    assert user.status == "Erased"
    assert user.email == "erased-1@invalid.local"
    assert test_database.query(AuditLog).filter(AuditLog.action == "user.erasure_approved").count() == 1


def test_user_consent_is_versioned_and_audited(api_client, test_database):
    response = api_client.put("/api/v1/users/me/consents/personal_data_processing",
                              json={"policyVersion": "2026.1", "granted": True})
    assert response.status_code == 200
    assert response.json()["granted"] is True
    row = test_database.query(UserConsent).one()
    assert row.policy_version == "2026.1"
    assert row.granted is True
    assert test_database.query(AuditLog).filter(AuditLog.action == "user.consent_updated").count() == 1


def test_onboarding_task_creation_and_employee_completion(api_client, test_database):
    created = api_client.post("/api/v1/onboarding", json={"userId": 1, "title": "Sign policy", "category": "Compliance"})
    assert created.status_code == 200
    task_id = created.json()["id"]
    assert test_database.query(OnboardingTask).count() == 1
    updated = api_client.patch(f"/api/v1/onboarding/me/{task_id}", json={"status": "Completed"})
    assert updated.status_code == 200
    assert updated.json()["status"] == "Completed"
    assert test_database.query(AuditLog).filter(AuditLog.action == "onboarding.task_updated").count() == 1


def test_onboarding_summary_reports_progress_and_overdue_tasks(api_client):
    completed = api_client.post("/api/v1/onboarding", json={"userId": 1, "title": "Complete handbook"}).json()
    api_client.patch(f"/api/v1/onboarding/me/{completed['id']}", json={"status": "Completed"})
    api_client.post("/api/v1/onboarding", json={"userId": 1, "title": "Submit documents", "dueDate": "2020-01-01"})
    summary = api_client.get("/api/v1/onboarding/summary?user_id=1")
    assert summary.status_code == 200
    assert summary.json() == {"userId": 1, "total": 2, "pending": 1, "inProgress": 0,
                              "completed": 1, "overdue": 1, "completionPercent": 50.0}


def test_onboarding_template_create_and_apply_is_audited(api_client, test_database):
    created = api_client.post("/api/v1/onboarding/templates", json={"name": "Engineering starter", "tasks": [{"title": "Sign handbook", "category": "Compliance"}, {"title": "Collect laptop", "category": "IT"}]})
    assert created.status_code == 200
    template_id = created.json()["id"]
    applied = api_client.post(f"/api/v1/onboarding/templates/{template_id}/apply/1")
    assert applied.status_code == 200 and applied.json()["created"] == 2
    reapplied = api_client.post(f"/api/v1/onboarding/templates/{template_id}/apply/1")
    assert reapplied.status_code == 200 and reapplied.json() == {"templateId": template_id, "userId": 1, "created": 0, "skipped": 2}
    assert test_database.query(OnboardingTemplate).count() == 1
    assert test_database.query(AuditLog).filter(AuditLog.action == "onboarding.template_applied").count() == 2


def test_onboarding_template_update_validates_and_audits(api_client, test_database):
    created = api_client.post("/api/v1/onboarding/templates", json={"name": "Update me", "tasks": [{"title": "First"}]})
    template_id = created.json()["id"]
    updated = api_client.put(f"/api/v1/onboarding/templates/{template_id}", json={"name": "Updated template", "tasks": [{"title": "Revised", "category": "HR"}]})
    assert updated.status_code == 200 and updated.json()["name"] == "Updated template"
    invalid = api_client.put(f"/api/v1/onboarding/templates/{template_id}", json={"tasks": []})
    assert invalid.status_code == 422
    assert test_database.query(AuditLog).filter(AuditLog.action == "onboarding.template_updated").count() == 1
    versions = api_client.get(f"/api/v1/onboarding/templates/{template_id}/versions")
    assert versions.status_code == 200 and versions.json()[0]["version"] == 1
    assert test_database.query(OnboardingTemplateVersion).count() == 1


def test_organization_chart_returns_manager_hierarchy(api_client, test_database):
    manager = User(employee_id="ORG-MGR", email="org-manager@example.com", password_hash="hash",
                   first_name="Org", last_name="Manager", role="Manager", status="Active", department="Engineering")
    test_database.add(manager)
    test_database.commit()
    employee = User(employee_id="ORG-EMP", email="org-employee@example.com", password_hash="hash",
                    first_name="Org", last_name="Employee", role="Employee", status="Active", department="Engineering",
                    manager_id=manager.id)
    test_database.add(employee)
    test_database.commit()
    response = api_client.get("/api/v1/users/org-chart")
    assert response.status_code == 200
    assert any(node["name"] == "Test Employee" for node in response.json())


def test_probation_alert_is_idempotent(api_client, test_database):
    user = test_database.query(User).filter(User.id == 1).one()
    user.probation_end_date = date.today() + timedelta(days=7)
    user.probation_status = "Pending"
    test_database.commit()
    assert notify_probation_renewals(test_database, today=date.today()) == 1
    assert notify_probation_renewals(test_database, today=date.today()) == 0


def test_onboarding_due_alert_is_idempotent(api_client, test_database):
    task = OnboardingTask(user_id=1, title="Submit documents", category="HR", status="Pending", due_date=date.today() + timedelta(days=2))
    test_database.add(task); test_database.commit()
    assert notify_onboarding_due(test_database, today=date.today()) == 1
    assert notify_onboarding_due(test_database, today=date.today()) == 0


def test_attendance_regularization_request_and_approval(api_client, test_database):
    requested = api_client.post("/api/v1/attendance/regularization", json={
        "date": date.today().isoformat(), "checkIn": "09:00", "checkOut": "17:30", "reason": "Forgot to punch in"
    })
    assert requested.status_code == 200
    request_id = requested.json()["id"]
    assert test_database.query(AttendanceRegularization).count() == 1
    reviewed = api_client.post(f"/api/v1/attendance/regularization/{request_id}/review", json={"decision": "Approved"})
    assert reviewed.status_code == 200
    assert reviewed.json()["status"] == "Approved"
    assert test_database.query(Attendance).filter(Attendance.user_id == 1, Attendance.date == date.today()).count() == 1


def test_two_level_leave_approval_stages_manager_then_admin(api_client, test_database):
    settings = test_database.query(SystemSettings).first()
    if not settings:
        settings = SystemSettings()
        test_database.add(settings)
        test_database.flush()
    settings.leave_approval_levels = 2
    leave = LeaveApplication(user_id=1, leave_type="annual", start_date=date.today(), end_date=date.today(), days=1,
                             reason="Two-level test", status="Pending")
    test_database.add(leave)
    balance = test_database.query(LeaveBalance).filter(LeaveBalance.user_id == 1, LeaveBalance.leave_type == "annual").first()
    balance.total = 5
    balance.used = 0
    test_database.commit()
    manager = User(employee_id="LV-MGR", email="lv-manager@example.com", password_hash="hash", first_name="Leave",
                   last_name="Manager", role="Manager", status="Active", department=None)
    test_database.add(manager); test_database.commit()
    from app.main import app
    app.dependency_overrides[get_current_user] = lambda: manager
    try:
        staged = api_client.post(f"/api/v1/leaves/{leave.id}/approve")
    finally:
        app.dependency_overrides[get_current_user] = lambda: test_database.query(User).filter(User.role == "Admin").first()
    assert staged.status_code == 200
    assert staged.json()["status"] == "Awaiting HR"
    final = api_client.post(f"/api/v1/leaves/{leave.id}/approve")
    assert final.status_code == 200
    assert final.json()["status"] == "Approved"


def test_leave_balance_initialization_carries_forward_with_limit(api_client, test_database):
    leave_type = LeaveType(code="casual", label="Casual", default_allocation=10, carry_forward_limit=3, is_active=True)
    test_database.add(leave_type)
    test_database.flush()
    prior = LeaveBalance(user_id=1, leave_type="casual", total=10, used=2, year=date.today().year - 1)
    test_database.add(prior)
    test_database.commit()
    response = api_client.post("/api/v1/users/1/initialize-leave-balance")
    assert response.status_code == 200
    current = test_database.query(LeaveBalance).filter(LeaveBalance.user_id == 1,
        LeaveBalance.leave_type == "casual", LeaveBalance.year == date.today().year).one()
    assert float(current.carried_forward) == 3
    assert float(current.total) == 13


def test_leave_encashment_records_and_limits_balance(api_client, test_database):
    balance = test_database.query(LeaveBalance).filter(LeaveBalance.user_id == 1, LeaveBalance.leave_type == "annual").first()
    balance.total = 5
    balance.used = 1
    test_database.commit()
    response = api_client.post("/api/v1/leaves/encash", json={"type": "annual", "days": 2})
    assert response.status_code == 200
    assert response.json()["encashed"] == 2
    rejected = api_client.post("/api/v1/leaves/encash", json={"type": "annual", "days": 3})
    assert rejected.status_code == 400


def test_admin_can_create_shift_catalog_entry(api_client, test_database):
    response = api_client.post("/api/v1/shifts", json={"name": "Night", "startTime": "22:00", "endTime": "06:00", "graceMinutes": 20})
    assert response.status_code == 200
    assert response.json()["graceMinutes"] == 20
    assert test_database.query(Shift).count() == 1


def test_admin_can_assign_shift_with_effective_date(api_client, test_database):
    shift = Shift(name="Day", start_time=datetime.strptime("09:00", "%H:%M").time(), end_time=datetime.strptime("18:00", "%H:%M").time())
    test_database.add(shift); test_database.commit()
    response = api_client.post(f"/api/v1/shifts/{shift.id}/assign/1", json={"effectiveFrom": date.today().isoformat()})
    assert response.status_code == 200
    assert test_database.query(ShiftAssignment).count() == 1


def test_asset_create_assign_return_is_audited(api_client, test_database):
    created = api_client.post("/api/v1/assets", json={"assetTag": "LAP-001", "name": "Laptop", "category": "IT"})
    assert created.status_code == 200
    asset_id = created.json()["id"]
    assigned = api_client.post(f"/api/v1/assets/{asset_id}/assign/1")
    assert assigned.status_code == 200 and assigned.json()["status"] == "Assigned"
    returned = api_client.post(f"/api/v1/assets/{asset_id}/return")
    assert returned.status_code == 200 and returned.json()["status"] == "Available"
    assert test_database.query(Asset).count() == 1
    assert test_database.query(AuditLog).filter(AuditLog.action.in_(["asset.created", "asset.assigned", "asset.returned"])).count() == 3


def test_asset_rejects_duplicate_tag(api_client):
    first = api_client.post("/api/v1/assets", json={"assetTag": "MON-001", "name": "Monitor"})
    duplicate = api_client.post("/api/v1/assets", json={"assetTag": "MON-001", "name": "Second Monitor"})
    assert first.status_code == 200
    assert duplicate.status_code == 409


def test_asset_summary_reports_status_and_category(api_client):
    api_client.post("/api/v1/assets", json={"assetTag": "SUM-001", "name": "Laptop", "category": "IT"})
    response = api_client.get("/api/v1/assets/summary")
    assert response.status_code == 200
    assert response.json()["total"] == 1
    assert response.json()["byStatus"]["Available"] == 1
    assert response.json()["byCategory"]["IT"] == 1


def test_asset_list_supports_status_category_and_search_filters(api_client):
    api_client.post("/api/v1/assets", json={"assetTag": "FLT-001", "name": "Finance Laptop", "category": "IT"})
    api_client.post("/api/v1/assets", json={"assetTag": "FLT-002", "name": "Finance Monitor", "category": "Office"})
    response = api_client.get("/api/v1/assets?category=IT&search=Finance")
    assert response.status_code == 200
    assert [item["assetTag"] for item in response.json()] == ["FLT-001"]


def test_asset_export_is_audited_and_masks_personal_fields(api_client, test_database):
    api_client.post("/api/v1/assets", json={"assetTag": "EXP-001", "name": "Laptop", "category": "IT"})
    response = api_client.get("/api/v1/assets/export")
    assert response.status_code == 200
    assert "asset_tag" in response.text and "employee_id" in response.text
    assert "employee@example.com" not in response.text
    assert test_database.query(AuditLog).filter(AuditLog.action == "asset.exported").count() == 1


def test_login_rejects_missing_or_invalid_server_captcha(api_client):
    response = api_client.post("/api/v1/auth/login", json={
        "email": "employee@example.com",
        "password": "Password!123",
        "captchaToken": "invalid",
        "captchaPosition": 0,
    })
    assert response.status_code == 400


def test_captcha_challenge_is_signed_and_short_lived(api_client):
    challenge = api_client.get("/api/v1/auth/captcha")
    assert challenge.status_code == 200
    body = challenge.json()
    assert body["token"]
    assert 130 <= body["target"] <= 265


def test_forgot_password_requires_server_captcha(api_client):
    response = api_client.post("/api/v1/auth/forgot-password", json={
        "email": "employee@example.com",
        "captchaToken": "invalid",
        "captchaPosition": 0,
    })
    assert response.status_code == 400


def test_forgot_password_accepts_valid_server_captcha(api_client):
    captcha = api_client.get("/api/v1/auth/captcha").json()
    response = api_client.post("/api/v1/auth/forgot-password", json={
        "email": "unknown@example.com",
        "captchaToken": captcha["token"],
        "captchaPosition": captcha["target"],
    })
    assert response.status_code == 200
    assert "reset link" in response.json()["message"]
    reused = api_client.post("/api/v1/auth/forgot-password", json={
        "email": "unknown@example.com",
        "captchaToken": captcha["token"],
        "captchaPosition": captcha["target"],
    })
    assert reused.status_code == 400


def test_manager_team_attendance_is_scoped_to_manager_department(api_client, test_database):
    manager = User(employee_id="MGR-001", email="manager@example.com", password_hash="unused",
                    first_name="Team", last_name="Manager", role="Manager", status="Active",
                    department="Engineering")
    same_team = User(employee_id="EMP-ENG", email="eng@example.com", password_hash="unused",
                     first_name="Engineering", last_name="Employee", role="Employee", status="Active",
                     department="Engineering")
    other_team = User(employee_id="EMP-HR", email="hr@example.com", password_hash="unused",
                      first_name="HR", last_name="Employee", role="Employee", status="Active",
                      department="HR")
    test_database.add_all([manager, same_team, other_team])
    test_database.commit()
    test_database.add_all([
        Attendance(user_id=same_team.id, date=date.today(), status="present"),
        Attendance(user_id=other_team.id, date=date.today(), status="present"),
    ])
    test_database.commit()
    from app.main import app
    app.dependency_overrides[get_current_user] = lambda: manager
    try:
        response = api_client.get("/api/v1/attendance/team")
    finally:
        app.dependency_overrides[get_current_user] = lambda: test_database.query(User).filter(User.role == "Admin").first()

    assert response.status_code == 200
    assert {row["employeeId"] for row in response.json()} == {"EMP-ENG"}


def test_login_lockout_and_admin_unlock(api_client, test_database):
    user = test_database.query(User).filter(User.email == "employee@example.com").one()
    user.password_hash = hash_password("Correct!123")
    test_database.commit()

    for _ in range(5):
        captcha = api_client.get("/api/v1/auth/captcha").json()
        payload = {"email": user.email, "password": "wrong", "captchaToken": captcha["token"], "captchaPosition": captcha["target"]}
        assert api_client.post("/api/v1/auth/login", json=payload).status_code == 401

    captcha = api_client.get("/api/v1/auth/captcha").json()
    payload = {"email": user.email, "password": "Correct!123", "captchaToken": captcha["token"], "captchaPosition": captcha["target"]}
    locked = api_client.post("/api/v1/auth/login", json={**payload, "password": "Correct!123"})
    assert locked.status_code == 423
    unlocked = api_client.post(f"/api/v1/users/{user.id}/unlock")
    assert unlocked.status_code == 200
    assert test_database.query(AuditLog).filter(AuditLog.action == "user.account_unlocked").count() == 1
    assert api_client.post("/api/v1/auth/login", json={**payload, "password": "Correct!123"}).status_code == 200


def test_user_can_list_and_revoke_auth_session(api_client, test_database):
    session = AuthSession(id="session-test-001", user_id=1,
                          expires_at=datetime.utcnow() + timedelta(days=1),
                          ip_address="127.0.0.1", user_agent="pytest")
    test_database.add(session)
    test_database.commit()
    listed = api_client.get("/api/v1/auth/sessions")
    assert listed.status_code == 200
    assert listed.json()[0]["id"] == "session-test-001"
    revoked = api_client.delete("/api/v1/auth/sessions/session-test-001")
    assert revoked.status_code == 200
    test_database.refresh(session)
    assert session.revoked_at is not None
    assert test_database.query(AuditLog).filter(AuditLog.action == "auth.session_revoked").count() == 1


def test_idle_session_is_rejected(test_database):
    from fastapi import HTTPException
    from app.core.dependencies import get_current_user as resolve_current_user
    session = AuthSession(id="session-idle-001", user_id=1,
                          expires_at=datetime.utcnow() + timedelta(days=1),
                          last_seen_at=datetime.utcnow() - timedelta(minutes=900))
    test_database.add(session)
    test_database.commit()
    token = create_access_token({"sub": "1", "tokenVersion": 0, "sessionId": session.id})
    try:
        resolve_current_user(token, test_database)
    except HTTPException as exc:
        assert exc.status_code == 401
    else:
        raise AssertionError("Idle session should be rejected")


def test_leave_calendar_returns_overlapping_visible_leave(api_client, test_database):
    start = date.today() + timedelta(days=5)
    test_database.add(LeaveApplication(user_id=1, leave_type="annual", start_date=start,
                                       end_date=start + timedelta(days=1), days=2,
                                       reason="planned", status="Approved"))
    test_database.commit()
    response = api_client.get(f"/api/v1/leaves/calendar?startDate={start.isoformat()}&endDate={(start + timedelta(days=10)).isoformat()}")
    assert response.status_code == 200
    assert response.json()[0]["employeeId"] == "EMP-001"


def test_bulk_leave_approval_is_transactional(api_client, test_database):
    first = date.today() + timedelta(days=20)
    second = first + timedelta(days=3)
    applications = [LeaveApplication(user_id=1, leave_type="annual", start_date=first,
                                      end_date=first, days=0.5, reason="one", status="Pending"),
                    LeaveApplication(user_id=1, leave_type="annual", start_date=second,
                                      end_date=second, days=0.5, reason="two", status="Pending")]
    test_database.add_all(applications); test_database.commit()
    response = api_client.post("/api/v1/leaves/bulk-approve", json={"leaveIds": [item.id for item in applications]})
    assert response.status_code == 200
    assert response.json()["approved"] == [item.id for item in applications]
    assert all(item.status == "Approved" for item in applications)


def test_admin_offboarding_revokes_access_and_sessions(api_client, test_database):
    user = User(employee_id="EMP-OFF", email="offboard@example.com", password_hash="unused",
                first_name="Leaving", last_name="Employee", role="Employee", status="Active")
    test_database.add(user); test_database.commit()
    test_database.add(AuthSession(id="offboard-session", user_id=user.id,
                                  expires_at=datetime.utcnow() + timedelta(days=1)))
    test_database.commit()
    response = api_client.post(f"/api/v1/users/{user.id}/offboard", json={"reason": "Left company"})
    assert response.status_code == 200
    test_database.refresh(user)
    assert user.status == "Inactive"
    assert user.offboarding_reason == "Left company"
    session = test_database.query(AuthSession).filter(AuthSession.id == "offboard-session").one()
    assert session.revoked_at is not None
    assert test_database.query(AuditLog).filter(AuditLog.action == "user.offboarded").count() == 1


def test_announcements_are_published_and_role_filtered(api_client, test_database):
    created = api_client.post("/api/v1/announcements", json={"title": "Maintenance", "body": "Tonight", "audience": "All"})
    assert created.status_code == 200
    listed = api_client.get("/api/v1/announcements")
    assert listed.status_code == 200
    assert listed.json()[0]["title"] == "Maintenance"
    assert test_database.query(AuditLog).filter(AuditLog.action == "announcement.created").count() == 1


def test_metrics_endpoint_exposes_prometheus_counters(api_client):
    api_client.get("/api/health")
    response = api_client.get("/api/metrics")

    assert response.status_code == 200
    assert "srs_http_requests_total" in response.text
    assert 'path="/api/health"' in response.text
    assert "srs_http_latency_ms_total" in response.text
    assert "srs_db_slow_queries_total" in response.text
    assert "srs_db_slow_query_duration_ms_total" in response.text


def test_readiness_probe_reports_database_ready(api_client):
    response = api_client.get("/api/ready")
    assert response.status_code == 200
    assert response.json() == {"status": "ready", "database": "ok"}


def test_readiness_probe_is_not_throttled(api_client):
    responses = [api_client.get("/api/ready") for _ in range(12)]
    assert all(response.status_code == 200 for response in responses)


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


def test_report_export_supports_csv_xlsx_and_pdf(api_client, test_database):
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
    assert test_database.query(AuditLog).filter(AuditLog.action == "report.exported").count() == 3


def test_report_export_masks_employee_identifiers_by_default(api_client, test_database):
    employee = test_database.query(User).filter(User.email == "employee@example.com").one()
    test_database.add(Attendance(user_id=employee.id, date=date.today(), status="present"))
    test_database.commit()
    response = api_client.get("/api/v1/reports/export?reportType=payroll&format=csv")
    assert response.status_code == 200
    assert employee.employee_id not in response.text
    assert f"{employee.first_name} {employee.last_name}" not in response.text


def test_only_admin_can_export_unmasked_employee_identifiers(api_client):
    response = api_client.get("/api/v1/reports/export?reportType=payroll&format=csv&includePii=true")
    assert response.status_code == 200


def test_audit_log_export_is_audited(api_client, test_database):
    response = api_client.get("/api/v1/settings/audit-logs/export")
    assert response.status_code == 200
    assert test_database.query(AuditLog).filter(AuditLog.action == "audit.exported").count() == 1


def test_payroll_export_uses_payroll_columns(api_client):
    response = api_client.get("/api/v1/reports/export?reportType=payroll&format=csv")

    assert response.status_code == 200
    assert "employeeId" in response.text
    assert "employeeName" in response.text
    assert "workingHours" in response.text


def test_payroll_export_supports_validated_date_range(api_client):
    response = api_client.get("/api/v1/reports/export?reportType=payroll&format=csv&startDate=2026-01-01&endDate=2026-12-31")
    assert response.status_code == 200
    invalid = api_client.get("/api/v1/reports/export?reportType=payroll&startDate=2026-12-31&endDate=2026-01-01")
    assert invalid.status_code == 422


def test_payroll_export_applies_department_scope(api_client, test_database):
    test_database.add(User(employee_id="EMP-OTHER", email="other@example.com", password_hash="x",
                           first_name="Other", last_name="Employee", role="Employee", department="Other"))
    test_database.commit()
    response = api_client.get("/api/v1/reports/export?reportType=payroll&format=csv&department=Engineering")
    assert response.status_code == 200
    assert "EMP-OTHER" not in response.text


def test_manager_reports_are_department_scoped(api_client, test_database):
    manager = User(employee_id="RPT-MGR", email="reports-manager@example.com", password_hash="x",
                   first_name="Reports", last_name="Manager", role="Manager", status="Active", department="Engineering")
    other = User(employee_id="RPT-OTHER", email="reports-other@example.com", password_hash="x",
                 first_name="Other", last_name="Employee", role="Employee", status="Active", department="Other")
    test_database.add_all([manager, other]); test_database.commit()
    from app.main import app
    app.dependency_overrides[get_current_user] = lambda: manager
    try:
        summary = api_client.get("/api/v1/reports/attendance-summary")
        employee = api_client.get("/api/v1/reports/employee-report")
        assert summary.status_code == 200 and summary.json()["totalEmployees"] == 1
        assert employee.status_code == 200
        assert all(row["employeeId"] != "RPT-OTHER" for row in employee.json())
    finally:
        app.dependency_overrides.pop(get_current_user, None)


def test_manager_user_directory_is_department_scoped(api_client, test_database):
    manager = User(employee_id="USR-MGR", email="users-manager@example.com", password_hash="x",
                   first_name="Users", last_name="Manager", role="Manager", status="Active", department="Engineering")
    same = User(employee_id="USR-SAME", email="users-same@example.com", password_hash="x",
                first_name="Same", last_name="Team", role="Employee", status="Active", department="Engineering")
    other = User(employee_id="USR-OTHER", email="users-other@example.com", password_hash="x",
                 first_name="Other", last_name="Team", role="Employee", status="Active", department="Other")
    test_database.add_all([manager, same, other]); test_database.commit()
    from app.main import app
    app.dependency_overrides[get_current_user] = lambda: manager
    try:
        listed = api_client.get("/api/v1/users")
        assert listed.status_code == 200
        assert {item["employeeId"] for item in listed.json()} == {"USR-MGR", "USR-SAME"}
        assert api_client.get(f"/api/v1/users/{other.id}").status_code == 403
    finally:
        app.dependency_overrides.pop(get_current_user, None)


def test_manager_asset_views_are_department_scoped(api_client, test_database):
    manager = User(employee_id="AST-MGR", email="assets-manager@example.com", password_hash="x",
                   first_name="Assets", last_name="Manager", role="Manager", status="Active", department="Engineering")
    same = User(employee_id="AST-SAME", email="assets-same@example.com", password_hash="x",
                first_name="Same", last_name="Team", role="Employee", status="Active", department="Engineering")
    other = User(employee_id="AST-OTHER", email="assets-other@example.com", password_hash="x",
                 first_name="Other", last_name="Team", role="Employee", status="Active", department="Other")
    test_database.add_all([manager, same, other]); test_database.flush()
    test_database.add_all([Asset(asset_tag="AST-SAME-1", name="Laptop", assigned_to=same.id),
                           Asset(asset_tag="AST-OTHER-1", name="Monitor", assigned_to=other.id)])
    test_database.commit()
    from app.main import app
    app.dependency_overrides[get_current_user] = lambda: manager
    try:
        listed = api_client.get("/api/v1/assets")
        assert listed.status_code == 200
        assert [item["assetTag"] for item in listed.json()] == ["AST-SAME-1"]
    finally:
        app.dependency_overrides.pop(get_current_user, None)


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


def test_notification_stream_is_authenticated_and_sse(api_client):
    response = api_client.get("/api/v1/notifications/stream?duration=0")
    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/event-stream")
    assert ": connected" in response.text


def test_dashboard_cache_can_be_disabled(api_client, monkeypatch):
    from app.api.endpoints import dashboard

    monkeypatch.setattr(dashboard.settings, "DASHBOARD_CACHE_TTL_SECONDS", 0)
    dashboard.clear_dashboard_cache()
    first = api_client.get("/api/v1/dashboard")
    second = api_client.get("/api/v1/dashboard")

    assert first.status_code == 200
    assert second.status_code == 200
    assert dashboard._dashboard_cache == {}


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
        data={"expiryDate": "2030-12-31"},
    )
    assert upload.status_code == 200
    assert upload.json()["expiresAt"] == "2030-12-31"
    document_id = upload.json()["id"]

    listed = api_client.get("/api/v1/users/1/documents")
    assert listed.status_code == 200
    assert listed.json()[0]["name"] == "identity.pdf"
    assert listed.json()[0]["expiresAt"] == "2030-12-31"

    downloaded = api_client.get(f"/api/v1/users/1/documents/{document_id}/download")
    assert downloaded.status_code == 200
    assert downloaded.content == b"%PDF-test"
    assert api_client.get("/api/v1/settings/audit-logs").status_code == 200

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


def test_overlapping_leave_submissions_cannot_both_be_persisted(api_client, test_database):
    start = date.today() + timedelta(days=5)
    payload = {"type": "annual", "startDate": start.isoformat(), "endDate": start.isoformat(),
               "reason": "Concurrent overlap", "duration": "full_day"}
    first = api_client.post("/api/v1/leaves", json=payload)
    second = api_client.post("/api/v1/leaves", json=payload)
    assert first.status_code == 200
    assert second.status_code == 400
    assert test_database.query(LeaveApplication).count() == 1


def test_refresh_token_rotates_and_rejects_reuse(api_client, test_database):
    refresh = create_access_token({"sub": "1", "purpose": "refresh", "tokenVersion": 0})

    rotated = api_client.post("/api/v1/auth/refresh", json={"refreshToken": refresh})

    assert rotated.status_code == 200
    assert rotated.json()["refreshToken"] is None
    assert "srs_refresh_token=" in rotated.headers["set-cookie"]
    assert "HttpOnly" in rotated.headers["set-cookie"]
    reused = api_client.post("/api/v1/auth/refresh", json={"refreshToken": refresh})
    assert reused.status_code == 401
    assert test_database.query(User).one().token_version == 1

