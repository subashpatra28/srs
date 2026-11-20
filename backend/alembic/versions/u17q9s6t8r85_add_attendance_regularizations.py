"""Add employee attendance regularization requests.

Revision ID: u17q9s6t8r85
Revises: t06p8r5s7q84
"""

from alembic import op
import sqlalchemy as sa

revision = "u17q9s6t8r85"
down_revision = "t06p8r5s7q84"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "attendance_regularizations",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("attendance_id", sa.Integer(), sa.ForeignKey("attendance.id", ondelete="SET NULL"), nullable=True),
        sa.Column("attendance_date", sa.Date(), nullable=False),
        sa.Column("requested_check_in", sa.String(length=5), nullable=True),
        sa.Column("requested_check_out", sa.String(length=5), nullable=True),
        sa.Column("reason", sa.Text(), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False, server_default="Pending"),
        sa.Column("reviewer_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("review_note", sa.Text(), nullable=True),
        sa.Column("created_at", sa.TIMESTAMP(), server_default=sa.func.now(), nullable=False),
        sa.Column("reviewed_at", sa.TIMESTAMP(), nullable=True),
    )
    op.create_index("ix_attendance_regularizations_user_id", "attendance_regularizations", ["user_id"])


def downgrade() -> None:
    op.drop_index("ix_attendance_regularizations_user_id", table_name="attendance_regularizations")
    op.drop_table("attendance_regularizations")
