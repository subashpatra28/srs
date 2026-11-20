"""Store newly generated device API keys as hashes.

Legacy plaintext keys remain readable during the migration window and can be
rotated from the device administration screen.
"""
from alembic import op
import sqlalchemy as sa

revision = "ab84a6c3z5y22"
down_revision = "aa73z5b2y4x11"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("devices", sa.Column("api_key_hash", sa.String(length=128), nullable=True))


def downgrade() -> None:
    op.drop_column("devices", "api_key_hash")
