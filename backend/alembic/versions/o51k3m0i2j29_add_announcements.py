"""add announcements

Revision ID: o51k3m0i2j29
Revises: n40j8l2f9h18
"""
from alembic import op
import sqlalchemy as sa

revision = "o51k3m0i2j29"
down_revision = "n40j8l2f9h18"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table("announcements",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("title", sa.String(length=160), nullable=False),
        sa.Column("body", sa.Text(), nullable=False),
        sa.Column("audience", sa.String(length=20), nullable=False, server_default="All"),
        sa.Column("publish_date", sa.Date(), nullable=False),
        sa.Column("expires_at", sa.Date(), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("created_by", sa.Integer(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("created_at", sa.TIMESTAMP(), server_default=sa.func.now()),
    )


def downgrade() -> None:
    op.drop_table("announcements")
