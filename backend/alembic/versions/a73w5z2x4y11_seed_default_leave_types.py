"""Seed the built-in leave types used by the leave application flow."""
from alembic import op


revision = "a73w5z2x4y11"
down_revision = "z62v4y1x3w10"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        INSERT INTO leave_types (code, label, color, default_allocation, is_active, carry_forward_limit)
        VALUES
            ('sick', 'Sick Leave', '#f59e0b', 10, TRUE, 0),
            ('casual', 'Casual Leave', '#3b82f6', 10, TRUE, 0),
            ('annual', 'Annual Leave', '#10b981', 15, TRUE, 0),
            ('unpaid', 'Unpaid Leave', '#6b7280', 0, TRUE, 0)
        ON CONFLICT (code) DO NOTHING
    """)


def downgrade() -> None:
    op.execute("DELETE FROM leave_types WHERE code IN ('sick', 'casual', 'annual', 'unpaid')")
