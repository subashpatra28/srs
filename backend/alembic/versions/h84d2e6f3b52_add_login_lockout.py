"""add persistent login lockout state

Revision ID: h84d2e6f3b52
Revises: g73c1d5e9a42
"""
from alembic import op
import sqlalchemy as sa

revision = "h84d2e6f3b52"
down_revision = "g73c1d5e9a42"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("failed_login_attempts", sa.Integer(), nullable=False, server_default="0"))
    op.add_column("users", sa.Column("locked_until", sa.TIMESTAMP(), nullable=True))


def downgrade() -> None:
    op.drop_column("users", "locked_until")
    op.drop_column("users", "failed_login_attempts")
