"""Rewrite legacy plaintext user phone values.

Usage from backend/:
  python scripts/migrate_pii.py                 # dry run
  python scripts/migrate_pii.py --apply         # encrypt and commit
"""

import argparse

from app.core.database import SessionLocal
from app.core.pii import reencrypt_legacy_phone_values


parser = argparse.ArgumentParser(description="Encrypt legacy plaintext user phone values")
parser.add_argument("--apply", action="store_true", help="write encrypted values; default is dry-run")
args = parser.parse_args()

with SessionLocal() as db:
    print(reencrypt_legacy_phone_values(db, apply=args.apply))
