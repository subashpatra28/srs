"""add scheduled report delivery retry state

Revision ID: k17g5h9c6e85
Revises: j06f4g8b5d74
"""
from alembic import op
import sqlalchemy as sa

revision = "k17g5h9c6e85"
down_revision = "j06f4g8b5d74"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("scheduled_reports", sa.Column("retry_count", sa.Integer(), nullable=False, server_default="0"))
    op.add_column("scheduled_reports", sa.Column("last_attempt_at", sa.TIMESTAMP(), nullable=True))
    op.add_column("scheduled_reports", sa.Column("last_error", sa.String(length=500), nullable=True))


def downgrade() -> None:
    op.drop_column("scheduled_reports", "last_error")
    op.drop_column("scheduled_reports", "last_attempt_at")
    op.drop_column("scheduled_reports", "retry_count")
