import os
from collections import defaultdict, deque
from threading import Lock
from time import monotonic


WINDOW_SECONDS = int(os.getenv("LOGIN_RATE_LIMIT_WINDOW_SECONDS", "900"))
MAX_ATTEMPTS = int(os.getenv("LOGIN_RATE_LIMIT_MAX_ATTEMPTS", "5"))
GLOBAL_WINDOW_SECONDS = int(os.getenv("GLOBAL_RATE_LIMIT_WINDOW_SECONDS", "60"))
GLOBAL_MAX_REQUESTS = int(os.getenv("GLOBAL_RATE_LIMIT_MAX_REQUESTS", "120"))
_attempts: dict[str, deque[float]] = defaultdict(deque)
_lock = Lock()
_redis_client = None


def _redis():
    global _redis_client
    redis_url = os.getenv("REDIS_URL")
    if not redis_url:
        return None
    if _redis_client is None:
        try:
            import redis
            _redis_client = redis.Redis.from_url(redis_url, decode_responses=True)
        except ImportError:
            return None
    return _redis_client


def _redis_key(key: str) -> str:
    return f"srs:login-attempts:{key}"


def _global_redis_key(key: str) -> str:
    return f"srs:global-requests:{key}"


def is_request_rate_limited(key: str) -> bool:
    """Return True when a client has exceeded the global request budget."""
    client = _redis()
    now = monotonic()
    if client:
        redis_key = _global_redis_key(key)
        client.zremrangebyscore(redis_key, 0, now - GLOBAL_WINDOW_SECONDS)
        return int(client.zcard(redis_key)) >= GLOBAL_MAX_REQUESTS
    with _lock:
        return len(_prune_global(key, now)) >= GLOBAL_MAX_REQUESTS


def record_request(key: str) -> None:
    client = _redis()
    now = monotonic()
    if client:
        redis_key = _global_redis_key(key)
        pipeline = client.pipeline()
        pipeline.zadd(redis_key, {f"{now}:{monotonic()}": now})
        pipeline.expire(redis_key, GLOBAL_WINDOW_SECONDS)
        pipeline.execute()
        return
    with _lock:
        _prune_global(key, now).append(now)


def _prune_global(key: str, now: float) -> deque[float]:
    bucket_key = f"global:{key}"
    attempts = _attempts[bucket_key]
    while attempts and now - attempts[0] >= GLOBAL_WINDOW_SECONDS:
        attempts.popleft()
    return attempts


def _prune(key: str, now: float) -> deque[float]:
    attempts = _attempts[key]
    while attempts and now - attempts[0] >= WINDOW_SECONDS:
        attempts.popleft()
    return attempts


def is_login_blocked(key: str) -> bool:
    client = _redis()
    if client:
        now = monotonic()
        redis_key = _redis_key(key)
        client.zremrangebyscore(redis_key, 0, now - WINDOW_SECONDS)
        return int(client.zcard(redis_key)) >= MAX_ATTEMPTS
    with _lock:
        return len(_prune(key, monotonic())) >= MAX_ATTEMPTS


def record_login_failure(key: str) -> None:
    client = _redis()
    if client:
        now = monotonic()
        redis_key = _redis_key(key)
        pipeline = client.pipeline()
        pipeline.zadd(redis_key, {str(now): now})
        pipeline.expire(redis_key, WINDOW_SECONDS)
        pipeline.execute()
        return
    with _lock:
        now = monotonic()
        _prune(key, now).append(now)


def clear_login_failures(key: str) -> None:
    client = _redis()
    if client:
        client.delete(_redis_key(key))
        return
    with _lock:
        _attempts.pop(key, None)


def clear_login_failures_for_email(email: str) -> None:
    """Clear login throttles for an account after an administrative unlock."""
    suffix = f":{email.lower()}"
    client = _redis()
    if client:
        for key in client.scan_iter(match=f"{_redis_key('*')}"):
            if key.endswith(suffix):
                client.delete(key)
        return
    with _lock:
        for key in list(_attempts):
            if key.endswith(suffix):
                _attempts.pop(key, None)
