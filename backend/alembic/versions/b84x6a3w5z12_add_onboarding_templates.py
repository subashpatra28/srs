"""Add reusable onboarding templates.

Revision ID: b84x6a3w5z12
Revises: a73w5z2v4x11
"""
from alembic import op
import sqlalchemy as sa

revision = "b84x6a3w5z12"
down_revision = "a73w5z2v4x11"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table("onboarding_templates",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("tasks_json", sa.JSON(), nullable=False),
        sa.Column("is_active", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("created_at", sa.TIMESTAMP(), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint("name", name="uq_onboarding_templates_name"))


def downgrade() -> None:
    op.drop_table("onboarding_templates")
