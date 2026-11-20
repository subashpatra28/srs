"""Add asset management foundation.

Revision ID: a73w5z2v4x11
Revises: z62v4y1x3w10, ac95b7d4a6z33
"""
from alembic import op
import sqlalchemy as sa

revision = "a73w5z2v4x11"
down_revision = ("z62v4y1x3w10", "ac95b7d4a6z33")
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table("assets",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("asset_tag", sa.String(length=80), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("category", sa.String(length=50), nullable=False, server_default="General"),
        sa.Column("status", sa.String(length=20), nullable=False, server_default="Available"),
        sa.Column("assigned_to", sa.Integer(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("assigned_at", sa.Date(), nullable=True),
        sa.Column("returned_at", sa.Date(), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("created_at", sa.TIMESTAMP(), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint("asset_tag", name="uq_assets_asset_tag"))
    op.create_index("ix_assets_asset_tag", "assets", ["asset_tag"])
    op.create_index("ix_assets_assigned_to", "assets", ["assigned_to"])


def downgrade() -> None:
    op.drop_index("ix_assets_assigned_to", table_name="assets")
    op.drop_index("ix_assets_asset_tag", table_name="assets")
    op.drop_table("assets")
