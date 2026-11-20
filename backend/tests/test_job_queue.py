from app.services.job_queue import enqueue


def test_job_queue_uses_local_fallback(monkeypatch):
    monkeypatch.delenv("JOB_QUEUE_HANDLER", raising=False)
    assert enqueue("notifications.retry", {"limit": 3}, lambda: "ran-locally") == "ran-locally"


def test_job_queue_rejects_invalid_handler(monkeypatch):
    monkeypatch.setenv("JOB_QUEUE_HANDLER", "not-a-handler")
    try:
        enqueue("notifications.retry", {})
    except RuntimeError as exc:
        assert "module:function" in str(exc)
    else:
        raise AssertionError("invalid queue handler should fail closed")
