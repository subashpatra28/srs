"""Add versioned user consent records.

Revision ID: r84n6p3q5m62
Revises: q73m5o2p4l51
"""

from alembic import op
import sqlalchemy as sa

revision = "r84n6p3q5m62"
down_revision = "q73m5o2p4l51"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "user_consents",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("consent_type", sa.String(length=80), nullable=False),
        sa.Column("policy_version", sa.String(length=30), nullable=False),
        sa.Column("granted", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("granted_at", sa.TIMESTAMP(), nullable=True),
        sa.Column("updated_at", sa.TIMESTAMP(), server_default=sa.func.now()),
        sa.UniqueConstraint("user_id", "consent_type", name="uq_user_consent_type"),
    )


def downgrade() -> None:
    op.drop_table("user_consents")
