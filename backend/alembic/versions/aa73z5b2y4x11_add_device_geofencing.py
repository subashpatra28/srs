"""Add optional device geofence coordinates.

Revision ID: aa73z5b2y4x11
Revises: z62v4y1x3w10
"""
from alembic import op
import sqlalchemy as sa
revision = "aa73z5b2y4x11"
down_revision = "z62v4y1x3w10"
branch_labels = None
depends_on = None
def upgrade() -> None:
    op.add_column("devices", sa.Column("latitude", sa.Float(), nullable=True))
    op.add_column("devices", sa.Column("longitude", sa.Float(), nullable=True))
    op.add_column("devices", sa.Column("geofence_radius_meters", sa.Integer(), nullable=True))
def downgrade() -> None:
    op.drop_column("devices", "geofence_radius_meters")
    op.drop_column("devices", "longitude")
    op.drop_column("devices", "latitude")
