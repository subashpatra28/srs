"""add document expiry dates

Revision ID: n40j8l2f9h18
Revises: m39i7k1e8g07
"""
from alembic import op
import sqlalchemy as sa

revision = "n40j8l2f9h18"
down_revision = "m39i7k1e8g07"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("user_documents", sa.Column("expires_at", sa.Date(), nullable=True))


def downgrade() -> None:
    op.drop_column("user_documents", "expires_at")
