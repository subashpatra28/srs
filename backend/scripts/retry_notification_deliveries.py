from app.core.database import SessionLocal
from app.services.notification_service import retry_failed_deliveries


def main() -> None:
    db = SessionLocal()
    try:
        count = retry_failed_deliveries(db)
        print(f"Requeued {count} notification delivery attempt(s).")
    finally:
        db.close()


if __name__ == "__main__":
    main()
