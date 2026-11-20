"""add managed holiday calendar

Revision ID: l28h6j0d7f96
Revises: k17g5h9c6e85
"""
from alembic import op
import sqlalchemy as sa

revision = "l28h6j0d7f96"
down_revision = "k17g5h9c6e85"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table("holidays",
                    sa.Column("id", sa.Integer(), primary_key=True),
                    sa.Column("holiday_date", sa.Date(), nullable=False),
                    sa.Column("name", sa.String(length=120), nullable=False),
                    sa.UniqueConstraint("holiday_date"))


def downgrade() -> None:
    op.drop_table("holidays")
