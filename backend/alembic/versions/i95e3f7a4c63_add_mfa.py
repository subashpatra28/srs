"""add optional TOTP MFA state

Revision ID: i95e3f7a4c63
Revises: h84d2e6f3b52
"""
from alembic import op
import sqlalchemy as sa

revision = "i95e3f7a4c63"
down_revision = "h84d2e6f3b52"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("mfa_enabled", sa.Boolean(), nullable=False, server_default=sa.false()))
    op.add_column("users", sa.Column("mfa_secret", sa.String(length=64), nullable=True))


def downgrade() -> None:
    op.drop_column("users", "mfa_secret")
    op.drop_column("users", "mfa_enabled")
