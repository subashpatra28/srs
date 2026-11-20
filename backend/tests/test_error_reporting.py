from app.services.error_reporting import report_exception


def test_error_reporting_is_noop_without_handler(monkeypatch):
    monkeypatch.delenv("ERROR_REPORTER_HANDLER", raising=False)
    report_exception(ValueError("safe"), {"requestId": "test"})


def test_error_reporting_rejects_invalid_handler(monkeypatch):
    monkeypatch.setenv("ERROR_REPORTER_HANDLER", "invalid-handler")
    try:
        report_exception(ValueError("safe"), {})
    except RuntimeError as exc:
        assert "module:function" in str(exc)
    else:
        raise AssertionError("invalid reporter handler should fail closed")
