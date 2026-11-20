"""Add controlled personal-data erasure requests.

Revision ID: q73m5o2p4l51
Revises: p62l4n1o3k40
"""

from alembic import op
import sqlalchemy as sa

revision = "q73m5o2p4l51"
down_revision = "p62l4n1o3k40"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "erasure_requests",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False, server_default="Pending"),
        sa.Column("reason", sa.Text(), nullable=True),
        sa.Column("requested_at", sa.TIMESTAMP(), server_default=sa.func.now(), nullable=False),
        sa.Column("reviewed_at", sa.TIMESTAMP(), nullable=True),
        sa.Column("reviewed_by", sa.Integer(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
    )
    op.create_index("ix_erasure_requests_user_id", "erasure_requests", ["user_id"])


def downgrade() -> None:
    op.drop_index("ix_erasure_requests_user_id", table_name="erasure_requests")
    op.drop_table("erasure_requests")
