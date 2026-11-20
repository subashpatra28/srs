"""Add probation tracking fields.

Revision ID: t06p8r5s7q84
Revises: s95o7q4r6n73
"""

from alembic import op
import sqlalchemy as sa

revision = "t06p8r5s7q84"
down_revision = "s95o7q4r6n73"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("probation_end_date", sa.Date(), nullable=True))
    op.add_column("users", sa.Column("probation_status", sa.String(length=20), nullable=False, server_default="Pending"))


def downgrade() -> None:
    op.drop_column("users", "probation_status")
    op.drop_column("users", "probation_end_date")
