"""Add leave encashment tracking.

Revision ID: x40t2w9v1u08
Revises: w39s1v8u0t97
"""
from alembic import op
import sqlalchemy as sa
revision = "x40t2w9v1u08"
down_revision = "w39s1v8u0t97"
branch_labels = None
depends_on = None
def upgrade() -> None:
    op.add_column("leave_balances", sa.Column("encashed", sa.Numeric(6, 2), nullable=False, server_default="0"))
def downgrade() -> None:
    op.drop_column("leave_balances", "encashed")
