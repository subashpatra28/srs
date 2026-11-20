from app.core.database import SessionLocal
from app.services.onboarding_service import notify_onboarding_due


def main() -> None:
    db = SessionLocal()
    try:
        print(f"Created {notify_onboarding_due(db)} onboarding reminder(s)")
    finally:
        db.close()


if __name__ == "__main__":
    main()
