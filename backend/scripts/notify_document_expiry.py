import os

from app.core.database import SessionLocal
from app.services.document_expiry_service import notify_expiring_documents


def main() -> None:
    db = SessionLocal()
    try:
        days = int(os.getenv("DOCUMENT_EXPIRY_ALERT_DAYS", "30"))
        print(f"Created {notify_expiring_documents(db, days_ahead=days)} document expiry notification(s).")
    finally:
        db.close()


if __name__ == "__main__":
    main()
