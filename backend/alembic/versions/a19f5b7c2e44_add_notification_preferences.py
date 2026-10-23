"""add per-user notification preferences

Revision ID: a19f5b7c2e44
Revises: f81a4b2c9d10
"""
from alembic import op
import sqlalchemy as sa

revision = "a19f5b7c2e44"
down_revision = "f81a4b2c9d10"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "notification_preferences",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("leave_enabled", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("attendance_enabled", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("system_enabled", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id"),
    )


def downgrade() -> None:
    op.drop_table("notification_preferences")
