"""Add leave carry-forward policy and balance tracking.

Revision ID: w39s1v8u0t97
Revises: v28r0t7u9s96
"""
from alembic import op
import sqlalchemy as sa
revision = "w39s1v8u0t97"
down_revision = "v28r0t7u9s96"
branch_labels = None
depends_on = None
def upgrade() -> None:
    op.add_column("leave_types", sa.Column("carry_forward_limit", sa.Integer(), nullable=False, server_default="0"))
    op.add_column("leave_balances", sa.Column("carried_forward", sa.Numeric(6, 2), nullable=False, server_default="0"))
def downgrade() -> None:
    op.drop_column("leave_balances", "carried_forward")
    op.drop_column("leave_types", "carry_forward_limit")
