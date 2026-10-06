from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.api.endpoints import (
    auth, users, dashboard, attendance, leaves,
    devices, notifications, reports, settings as settings_router,
    departments   # ✅ add this
)

app = FastAPI(title=settings.APP_NAME)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS.split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for r in [auth, users, dashboard, attendance, leaves, devices,
          notifications, reports, settings_router, departments]:  # ✅ add here too
    app.include_router(r.router)

@app.get("/api/health")
def health():
    return {"status": "ok"}