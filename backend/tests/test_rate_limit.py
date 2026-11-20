from app.core import rate_limit


def test_login_rate_limit_blocks_after_configured_attempts(monkeypatch):
    monkeypatch.setattr(rate_limit, "MAX_ATTEMPTS", 2)
    monkeypatch.setattr(rate_limit, "WINDOW_SECONDS", 900)
    rate_limit._attempts.clear()

    key = "127.0.0.1:user@example.com"
    assert not rate_limit.is_login_blocked(key)
    rate_limit.record_login_failure(key)
    assert not rate_limit.is_login_blocked(key)
    rate_limit.record_login_failure(key)
    assert rate_limit.is_login_blocked(key)


def test_success_clears_login_failures():
    rate_limit._attempts.clear()
    key = "127.0.0.1:user@example.com"
    rate_limit.record_login_failure(key)
    rate_limit.clear_login_failures(key)

    assert not rate_limit.is_login_blocked(key)


def test_redis_rate_limit_provider_is_used(monkeypatch):
    class Pipeline:
        def __init__(self, client):
            self.client = client
        def zadd(self, key, values):
            self.client.entries.setdefault(key, []).extend(values.values())
        def expire(self, key, seconds):
            self.client.expiry[key] = seconds
        def execute(self):
            return None

    class FakeRedis:
        def __init__(self):
            self.entries = {}
            self.expiry = {}
        def pipeline(self):
            return Pipeline(self)
        def zremrangebyscore(self, key, minimum, maximum):
            self.entries[key] = [value for value in self.entries.get(key, []) if value > maximum]
        def zcard(self, key):
            return len(self.entries.get(key, []))
        def delete(self, key):
            self.entries.pop(key, None)

    fake = FakeRedis()
    monkeypatch.setenv("REDIS_URL", "redis://localhost:6379/0")
    monkeypatch.setattr(rate_limit, "_redis_client", fake)
    monkeypatch.setattr(rate_limit, "MAX_ATTEMPTS", 2)
    rate_limit.clear_login_failures("redis-user")

    rate_limit.record_login_failure("redis-user")
    assert not rate_limit.is_login_blocked("redis-user")
    rate_limit.record_login_failure("redis-user")
    assert rate_limit.is_login_blocked("redis-user")


def test_global_request_rate_limit(monkeypatch):
    monkeypatch.setattr(rate_limit, "GLOBAL_MAX_REQUESTS", 2)
    monkeypatch.setattr(rate_limit, "GLOBAL_WINDOW_SECONDS", 900)
    rate_limit._attempts.clear()

    assert not rate_limit.is_request_rate_limited("client:/api/v1/reports")
    rate_limit.record_request("client:/api/v1/reports")
    assert not rate_limit.is_request_rate_limited("client:/api/v1/reports")
    rate_limit.record_request("client:/api/v1/reports")
    assert rate_limit.is_request_rate_limited("client:/api/v1/reports")
