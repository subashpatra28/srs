import argparse

from app.core.database import SessionLocal
from app.services.retention_service import purge_retained_records


def main() -> None:
    parser = argparse.ArgumentParser(description="Review or apply SRS data-retention cleanup")
    parser.add_argument("--apply", action="store_true", help="Delete records past configured retention periods")
    args = parser.parse_args()
    db = SessionLocal()
    try:
        counts = purge_retained_records(db, apply=args.apply)
        mode = "deleted" if args.apply else "eligible"
        print(f"Retention records {mode}: {counts}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
