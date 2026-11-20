"""Add onboarding checklist tasks.

Revision ID: s95o7q4r6n73
Revises: r84n6p3q5m62
"""

from alembic import op
import sqlalchemy as sa

revision = "s95o7q4r6n73"
down_revision = "r84n6p3q5m62"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "onboarding_tasks",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("category", sa.String(length=50), nullable=False, server_default="General"),
        sa.Column("status", sa.String(length=20), nullable=False, server_default="Pending"),
        sa.Column("due_date", sa.Date(), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("completed_at", sa.TIMESTAMP(), nullable=True),
        sa.Column("created_at", sa.TIMESTAMP(), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_onboarding_tasks_user_id", "onboarding_tasks", ["user_id"])


def downgrade() -> None:
    op.drop_index("ix_onboarding_tasks_user_id", table_name="onboarding_tasks")
    op.drop_table("onboarding_tasks")
