"""Expand user phone storage for application-level encryption.

Revision ID: p62l4n1o3k40
Revises: o51k3m0i2j29
"""

from alembic import op
import sqlalchemy as sa

revision = "p62l4n1o3k40"
down_revision = "o51k3m0i2j29"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.alter_column("users", "phone", existing_type=sa.String(length=20), type_=sa.String(length=512), existing_nullable=True)


def downgrade() -> None:
    op.alter_column("users", "phone", existing_type=sa.String(length=512), type_=sa.String(length=20), existing_nullable=True)
