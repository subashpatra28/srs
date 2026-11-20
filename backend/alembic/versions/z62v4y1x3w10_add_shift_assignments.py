"""Add effective-dated shift assignments.

Revision ID: z62v4y1x3w10
Revises: y51u3x0w2v09
"""
from alembic import op
import sqlalchemy as sa
revision = "z62v4y1x3w10"
down_revision = "y51u3x0w2v09"
branch_labels = None
depends_on = None
def upgrade() -> None:
    op.create_table("shift_assignments",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("shift_id", sa.Integer(), sa.ForeignKey("shifts.id", ondelete="CASCADE"), nullable=False),
        sa.Column("effective_from", sa.Date(), nullable=False),
        sa.Column("effective_to", sa.Date(), nullable=True),
        sa.Column("created_at", sa.TIMESTAMP(), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint("user_id", "effective_from", name="uq_shift_assignment_start"))
    op.create_index("ix_shift_assignments_user_id", "shift_assignments", ["user_id"])
def downgrade() -> None:
    op.drop_index("ix_shift_assignments_user_id", table_name="shift_assignments")
    op.drop_table("shift_assignments")
