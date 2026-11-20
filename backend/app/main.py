import json
import logging
import os
import time
from uuid import uuid4
from collections import Counter

from fastapi import FastAPI, Request, Depends, Response
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database import get_db
from app.core import database as database_metrics
from app.core.rate_limit import is_request_rate_limited, record_request
from app.services.error_reporting import report_exception
from app.api.endpoints import (
    auth, users, dashboard, attendance, leaves,
    devices, notifications, reports, settings as settings_router, permissions,
    departments   # ✅ add this
)
from app.api.endpoints import documents
from app.api.endpoints import scheduled_reports
from app.api.endpoints import announcements
from app.api.endpoints import onboarding
from app.api.endpoints import shifts
from app.api.endpoints import assets

app = FastAPI(title=settings.APP_NAME)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS.split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format="%(message)s")
logger = logging.getLogger("srs.api")
request_counts = Counter()
status_counts = Counter()
latency_ms_total = 0.0


@app.middleware("http")
async def security_headers(request: Request, call_next):
    global latency_ms_total
    request_id = request.headers.get("X-Request-ID", str(uuid4()))
    started = time.perf_counter()
    rate_limit_exempt = request.url.path in {"/api/health", "/api/ready", "/api/metrics", "/docs", "/redoc", "/openapi.json"}
    if not rate_limit_exempt:
        client_ip = request.client.host if request.client else "unknown"
        rate_key = f"{client_ip}:{request.url.path}"
        if is_request_rate_limited(rate_key):
            response = Response("Too many requests", status_code=429, media_type="text/plain")
            response.headers["Retry-After"] = str(max(1, int(os.getenv("GLOBAL_RATE_LIMIT_WINDOW_SECONDS", "60"))))
            response.headers["X-Request-ID"] = request_id
            return response
        record_request(rate_key)
    try:
        response = await call_next(request)
    except Exception as exc:
        logger.exception(json.dumps({
            "request_id": request_id,
            "method": request.method,
            "path": request.url.path,
            "status": 500,
        }))
        try:
            report_exception(exc, {"requestId": request_id, "method": request.method, "path": request.url.path})
        except Exception:
            logger.exception("error_reporter_failed")
        response = Response("Internal server error", status_code=500, media_type="text/plain")
    if request.method in {"POST", "PUT", "PATCH", "DELETE"} and 200 <= response.status_code < 300:
        comment = request.headers.get("X-Action-Comment", "").strip()[:2000]
        user = getattr(request.state, "audit_user", None)
        db = getattr(request.state, "audit_db", None)
        if comment and user is not None and db is not None:
            from app.models.audit import AuditLog

            route = request.scope.get("route")
            path = getattr(route, "path", request.url.path)
            db.add(AuditLog(
                user_id=user.id,
                user_name=f"{user.first_name} {user.last_name}",
                user_role=user.role,
                action="user_action.comment",
                table_affected="api_actions",
                details={"method": request.method, "path": path, "comment": comment},
                ip_address=request.client.host if request.client else None,
                user_agent=request.headers.get("user-agent"),
            ))
            try:
                db.commit()
            except Exception:
                db.rollback()
                logger.exception("action_comment_audit_failed")
    response.headers["X-Request-ID"] = request_id
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    if request.url.path not in {"/docs", "/redoc", "/openapi.json"}:
        response.headers["Content-Security-Policy"] = "default-src 'self'; frame-ancestors 'none'; base-uri 'self'; object-src 'none'"
    if settings.AUTH_COOKIE_SECURE:
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    request_counts[request.url.path] += 1
    status_counts[response.status_code] += 1
    latency_ms_total += (time.perf_counter() - started) * 1000
    logger.info(json.dumps({
        "request_id": request_id,
        "method": request.method,
        "path": request.url.path,
        "status": response.status_code,
        "duration_ms": round((time.perf_counter() - started) * 1000, 2),
    }))
    return response

for r in [auth, users, dashboard, attendance, leaves, devices,
          notifications, reports, settings_router, departments, permissions, documents]:  # ✅ add here too
    app.include_router(r.router)

app.include_router(scheduled_reports.router)
app.include_router(announcements.router)
app.include_router(onboarding.router)
app.include_router(shifts.router)
app.include_router(assets.router)

@app.get("/api/health")
def health(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
        return {"status": "ok", "database": "ok"}
    except Exception:
        return {"status": "degraded", "database": "unavailable"}


@app.get("/api/ready")
def readiness(db: Session = Depends(get_db)):
    """Readiness probe: succeeds only when the application can query its DB."""
    try:
        db.execute(text("SELECT 1"))
        return {"status": "ready", "database": "ok"}
    except Exception:
        return JSONResponse({"status": "not_ready", "database": "unavailable"}, status_code=503)


@app.get("/api/metrics", include_in_schema=False)
def metrics():
    lines = [
        "# HELP srs_http_requests_total Total HTTP requests handled by path.",
        "# TYPE srs_http_requests_total counter",
    ]
    for path, count in sorted(request_counts.items()):
        lines.append(f'srs_http_requests_total{{path="{path}"}} {count}')
    lines.extend([
        "# HELP srs_http_responses_total Total HTTP responses by status code.",
        "# TYPE srs_http_responses_total counter",
    ])
    for status, count in sorted(status_counts.items()):
        lines.append(f'srs_http_responses_total{{status="{status}"}} {count}')
    lines.extend([
        "# HELP srs_http_latency_ms_total Total request latency in milliseconds.",
        "# TYPE srs_http_latency_ms_total counter",
        f"srs_http_latency_ms_total {latency_ms_total:.3f}",
        "# HELP srs_db_slow_queries_total Database queries exceeding DB_SLOW_QUERY_MS.",
        "# TYPE srs_db_slow_queries_total counter",
        f"srs_db_slow_queries_total {database_metrics.slow_query_count}",
        "# HELP srs_db_slow_query_duration_ms_total Cumulative duration of slow database queries.",
        "# TYPE srs_db_slow_query_duration_ms_total counter",
        f"srs_db_slow_query_duration_ms_total {database_metrics.slow_query_duration_ms:.3f}",
    ])
    return Response("\n".join(lines) + "\n", media_type="text/plain; version=0.0.4")
