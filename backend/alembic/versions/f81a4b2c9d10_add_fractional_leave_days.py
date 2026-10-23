"""allow half-day leave quantities

Revision ID: f81a4b2c9d10
Revises: c163d1dc8b11
"""
from alembic import op
import sqlalchemy as sa

revision = "f81a4b2c9d10"
down_revision = "c163d1dc8b11"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.alter_column("leave_balances", "total", type_=sa.Numeric(6, 2), existing_type=sa.Integer())
    op.alter_column("leave_balances", "used", type_=sa.Numeric(6, 2), existing_type=sa.Integer())
    op.alter_column("leave_applications", "days", type_=sa.Numeric(6, 2), existing_type=sa.Integer())


def downgrade() -> None:
    op.alter_column("leave_applications", "days", type_=sa.Integer(), existing_type=sa.Numeric(6, 2))
    op.alter_column("leave_balances", "used", type_=sa.Integer(), existing_type=sa.Numeric(6, 2))
    op.alter_column("leave_balances", "total", type_=sa.Integer(), existing_type=sa.Numeric(6, 2))
