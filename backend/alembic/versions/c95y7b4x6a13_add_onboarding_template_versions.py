"""Add onboarding template version snapshots.

Revision ID: c95y7b4x6a13
Revises: b84x6a3w5z12
"""
from alembic import op
import sqlalchemy as sa

revision = "c95y7b4x6a13"
down_revision = "b84x6a3w5z12"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table("onboarding_template_versions",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("template_id", sa.Integer(), sa.ForeignKey("onboarding_templates.id", ondelete="CASCADE"), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("tasks_json", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.TIMESTAMP(), server_default=sa.func.now(), nullable=False))
    op.create_index("ix_onboarding_template_versions_template_id", "onboarding_template_versions", ["template_id"])


def downgrade() -> None:
    op.drop_index("ix_onboarding_template_versions_template_id", table_name="onboarding_template_versions")
    op.drop_table("onboarding_template_versions")
