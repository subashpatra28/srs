def test_data_residency_is_admin_visible(api_client, monkeypatch):
    monkeypatch.setattr("app.api.endpoints.settings.app_settings.DATA_RESIDENCY_REGION", "IN-West")
    response = api_client.get("/api/v1/settings/data-residency")
    assert response.status_code == 200
    assert response.json()["region"] == "IN-West"
    assert response.json()["configured"] is True
    assert response.json()["policyStatus"] == "unapproved"


def test_residency_policy_status_validator_rejects_unknown_value():
    from app.core.config import Settings
    import pytest
    with pytest.raises(ValueError, match="DATA_RESIDENCY_POLICY_STATUS"):
        Settings(SECRET_KEY="x" * 40, DATABASE_URL="sqlite://", DATA_RESIDENCY_POLICY_STATUS="unknown")
