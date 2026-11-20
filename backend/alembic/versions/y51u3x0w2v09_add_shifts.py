"""Add shift catalog.

Revision ID: y51u3x0w2v09
Revises: x40t2w9v1u08
"""
from alembic import op
import sqlalchemy as sa
revision = "y51u3x0w2v09"
down_revision = "x40t2w9v1u08"
branch_labels = None
depends_on = None
def upgrade() -> None:
    op.create_table("shifts",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(length=80), nullable=False, unique=True),
        sa.Column("start_time", sa.Time(), nullable=False),
        sa.Column("end_time", sa.Time(), nullable=False),
        sa.Column("grace_minutes", sa.Integer(), nullable=False, server_default="15"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.TIMESTAMP(), server_default=sa.func.now(), nullable=False))
def downgrade() -> None:
    op.drop_table("shifts")
