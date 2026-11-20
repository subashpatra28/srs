"""Create idempotent in-app probation renewal alerts."""

from app.core.database import SessionLocal
from app.services.probation_service import notify_probation_renewals

with SessionLocal() as db:
    print({"notificationsCreated": notify_probation_renewals(db)})
