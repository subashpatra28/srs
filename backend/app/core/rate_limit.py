import os
from collections import defaultdict, deque
from threading import Lock
from time import monotonic


WINDOW_SECONDS = int(os.getenv("LOGIN_RATE_LIMIT_WINDOW_SECONDS", "900"))
MAX_ATTEMPTS = int(os.getenv("LOGIN_RATE_LIMIT_MAX_ATTEMPTS", "5"))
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
