import json
import logging
import time
from uuid import uuid4
from collections import Counter

from fastapi import FastAPI, Request, Depends, Response
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database import get_db
from app.api.endpoints import (
    auth, users, dashboard, attendance, leaves,
    devices, notifications, reports, settings as settings_router, permissions,
    departments   # ✅ add this
)
from app.api.endpoints import documents
from app.api.endpoints import scheduled_reports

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
    response = await call_next(request)
    response.headers["X-Request-ID"] = request_id
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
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

@app.get("/api/health")
def health(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
        return {"status": "ok", "database": "ok"}
    except Exception:
        return {"status": "degraded", "database": "unavailable"}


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
    ])
    return Response("\n".join(lines) + "\n", media_type="text/plain; version=0.0.4")
