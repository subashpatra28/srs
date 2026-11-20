"""Add configurable leave approval levels.

Revision ID: v28r0t7u9s96
Revises: u17q9s6t8r85
"""

from alembic import op
import sqlalchemy as sa

revision = "v28r0t7u9s96"
down_revision = "u17q9s6t8r85"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("system_settings", sa.Column("leave_approval_levels", sa.Integer(), nullable=False, server_default="1"))


def downgrade() -> None:
    op.drop_column("system_settings", "leave_approval_levels")
