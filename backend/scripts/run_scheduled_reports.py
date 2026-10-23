from app.core.database import SessionLocal
from app.services.scheduled_report_service import run_due_reports


def main() -> None:
    db = SessionLocal()
    try:
        print(f"Processed {run_due_reports(db)} scheduled report(s).")
    finally:
        db.close()


if __name__ == "__main__":
    main()
