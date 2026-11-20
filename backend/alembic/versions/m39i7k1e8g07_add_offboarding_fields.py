"""add offboarding fields

Revision ID: m39i7k1e8g07
Revises: l28h6j0d7f96
"""
from alembic import op
import sqlalchemy as sa

revision = "m39i7k1e8g07"
down_revision = "l28h6j0d7f96"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("offboarded_at", sa.TIMESTAMP(), nullable=True))
    op.add_column("users", sa.Column("offboarding_reason", sa.String(length=500), nullable=True))


def downgrade() -> None:
    op.drop_column("users", "offboarding_reason")
    op.drop_column("users", "offboarded_at")
