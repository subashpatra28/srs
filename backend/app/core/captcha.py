import os
from datetime import UTC, datetime, timedelta
from threading import Lock
from time import monotonic
from uuid import uuid4

from app.core.security import create_access_token, decode_token


CAPTCHA_TTL_SECONDS = 300
_challenges: dict[str, tuple[float, float]] = {}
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


def issue_captcha(target: int) -> str:
    nonce = str(uuid4())
    expires_at = datetime.now(UTC) + timedelta(seconds=CAPTCHA_TTL_SECONDS)
    token_data = {"purpose": "captcha", "jti": nonce, "target": target, "exp": expires_at}
    client = _redis()
    if client:
        client.set(f"srs:captcha:{nonce}", str(target), ex=CAPTCHA_TTL_SECONDS)
        return create_access_token(token_data)

    now = monotonic()
    with _lock:
        expired = [key for key, (_, expires_at) in _challenges.items() if expires_at <= now]
        for key in expired:
            _challenges.pop(key, None)
        _challenges[nonce] = (float(target), now + CAPTCHA_TTL_SECONDS)
    return create_access_token(token_data)


def consume_captcha(token: str, position: float, tolerance: int) -> bool:
    captcha = decode_token(token)
    if not captcha or captcha.get("purpose") != "captcha":
        return False

    nonce = captcha.get("jti")
    if not isinstance(nonce, str) or not nonce:
        return False

    target = captcha.get("target")
    if not isinstance(target, (int, float)):
        return False

    client = _redis()
    if client:
        key = f"srs:captcha:{nonce}"
        consumed = client.eval(
            """
            local stored = redis.call("GET", KEYS[1])
            if not stored then return 0 end
            redis.call("DEL", KEYS[1])
            if math.abs(tonumber(ARGV[1]) - tonumber(stored)) > tonumber(ARGV[2]) then return 0 end
            return 1
            """,
            1,
            key,
            str(position),
            str(tolerance),
        )
        return consumed == 1

    with _lock:
        challenge = _challenges.pop(nonce, None)
    if not challenge:
        return False
    stored_target, expires_at = challenge
    if expires_at <= monotonic():
        return False
    return abs(position - stored_target) <= tolerance
