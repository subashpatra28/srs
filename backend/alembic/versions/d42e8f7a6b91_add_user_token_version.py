"""add server-side token versioning

Revision ID: d42e8f7a6b91
Revises: b27c6d8e1f55
"""
from alembic import op
import sqlalchemy as sa


revision = "d42e8f7a6b91"
down_revision = "b27c6d8e1f55"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("token_version", sa.Integer(), nullable=False, server_default="0"))


def downgrade() -> None:
    op.drop_column("users", "token_version")
