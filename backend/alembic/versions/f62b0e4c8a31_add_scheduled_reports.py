"""add scheduled report definitions

Revision ID: f62b0e4c8a31
Revises: e51a9c3d7f20
"""
from alembic import op
import sqlalchemy as sa

revision = "f62b0e4c8a31"
down_revision = "e51a9c3d7f20"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "scheduled_reports",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("created_by", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("report_type", sa.String(length=30), nullable=False),
        sa.Column("frequency", sa.String(length=20), nullable=False),
        sa.Column("format", sa.String(length=10), nullable=False, server_default="pdf"),
        sa.Column("recipient_email", sa.String(length=255), nullable=False),
        sa.Column("enabled", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("next_run_at", sa.TIMESTAMP(), nullable=True),
        sa.Column("created_at", sa.TIMESTAMP(), server_default=sa.func.now()),
    )


def downgrade() -> None:
    op.drop_table("scheduled_reports")
