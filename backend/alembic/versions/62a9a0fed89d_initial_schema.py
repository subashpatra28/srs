"""Create the core schema used by the application.

The root revision must work against an empty database.  The old revision was
an autogenerate diff against an already-populated local database and attempted
to drop tables before creating anything.
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "62a9a0fed89d"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("employee_id", sa.String(50), nullable=False, unique=True),
        sa.Column("email", sa.String(100), nullable=False, unique=True),
        sa.Column("password_hash", sa.String(255), nullable=False),
        sa.Column("first_name", sa.String(50), nullable=False),
        sa.Column("last_name", sa.String(50), nullable=False),
        sa.Column("role", sa.String(20), nullable=False),
        sa.Column("department", sa.String(100)),
        sa.Column("phone", sa.String(20)),
        sa.Column("avatar", sa.String(255)),
        sa.Column("status", sa.String(20), server_default="Active"),
        sa.Column("join_date", sa.Date()),
        sa.Column("last_login", sa.TIMESTAMP()),
        sa.Column("created_at", sa.TIMESTAMP(), server_default=sa.func.now()),
        sa.Column("updated_at", sa.TIMESTAMP(), server_default=sa.func.now()),
        sa.Column("device_emp_code", sa.String(20), unique=True),
    )
    op.create_table(
        "attendance",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("date", sa.Date(), nullable=False),
        sa.Column("check_in", sa.TIMESTAMP()),
        sa.Column("check_out", sa.TIMESTAMP()),
        sa.Column("working_hours", sa.String(10)),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("remarks", sa.Text(), server_default=""),
        sa.Column("device_id", sa.String(50)),
        sa.Column("created_at", sa.TIMESTAMP(), server_default=sa.func.now()),
        sa.UniqueConstraint("user_id", "date"),
    )
    op.create_table(
        "leave_balances",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("leave_type", sa.String(20), nullable=False),
        sa.Column("total", sa.Integer(), server_default="0"),
        sa.Column("used", sa.Integer(), server_default="0"),
        sa.Column("year", sa.Integer(), nullable=False),
        sa.UniqueConstraint("user_id", "leave_type", "year"),
    )
    op.create_table(
        "leave_applications",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("leave_type", sa.String(20), nullable=False),
        sa.Column("start_date", sa.Date(), nullable=False),
        sa.Column("end_date", sa.Date(), nullable=False),
        sa.Column("days", sa.Integer(), nullable=False),
        sa.Column("reason", sa.Text(), nullable=False),
        sa.Column("status", sa.String(20), server_default="Pending"),
        sa.Column("approver_id", sa.Integer(), sa.ForeignKey("users.id")),
        sa.Column("approved_date", sa.TIMESTAMP()),
        sa.Column("rejection_reason", sa.Text()),
        sa.Column("applied_date", sa.TIMESTAMP(), server_default=sa.func.now()),
        sa.Column("updated_at", sa.TIMESTAMP(), server_default=sa.func.now()),
    )
    op.create_table(
        "devices",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("device_id", sa.String(50), nullable=False, unique=True),
        sa.Column("device_name", sa.String(100), nullable=False),
        sa.Column("type", sa.String(30), nullable=False),
        sa.Column("location", sa.String(150)),
        sa.Column("status", sa.String(20), server_default="Active"),
        sa.Column("api_key", sa.String(255)),
        sa.Column("ip_address", sa.String(50)),
        sa.Column("firmware_version", sa.String(30)),
        sa.Column("last_sync", sa.TIMESTAMP()),
        sa.Column("created_at", sa.TIMESTAMP(), server_default=sa.func.now()),
    )
    op.create_table(
        "device_logs",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("device_id", sa.String(50), nullable=False),
        sa.Column("employee_id", sa.String(50), nullable=False),
        sa.Column("employee_name", sa.String(100)),
        sa.Column("timestamp", sa.TIMESTAMP(), nullable=False),
        sa.Column("type", sa.String(20), nullable=False),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("raw_payload", postgresql.JSONB()),
    )
    op.create_table(
        "audit_logs",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="SET NULL")),
        sa.Column("user_name", sa.String(100)),
        sa.Column("user_role", sa.String(20)),
        sa.Column("action", sa.String(100), nullable=False),
        sa.Column("table_affected", sa.String(50)),
        sa.Column("details", postgresql.JSONB()),
        sa.Column("ip_address", sa.String(45)),
        sa.Column("user_agent", sa.Text()),
        sa.Column("created_at", sa.TIMESTAMP(), server_default=sa.func.now()),
    )
    op.create_table(
        "notifications",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("type", sa.String(20), nullable=False),
        sa.Column("priority", sa.String(20), server_default="medium"),
        sa.Column("title", sa.String(150), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("is_read", sa.Boolean(), server_default=sa.false()),
        sa.Column("action_url", sa.String(255)),
        sa.Column("metadata", postgresql.JSONB()),
        sa.Column("created_at", sa.TIMESTAMP(), server_default=sa.func.now()),
    )
    op.create_table(
        "system_settings",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("working_hours_start", sa.String(5), server_default="09:00"),
        sa.Column("working_hours_end", sa.String(5), server_default="18:00"),
        sa.Column("late_mark_threshold", sa.Integer(), server_default="15"),
        sa.Column("half_day_threshold", sa.Integer(), server_default="4"),
        sa.Column("annual_leave_allocation", sa.Integer(), server_default="15"),
        sa.Column("sick_leave_allocation", sa.Integer(), server_default="10"),
        sa.Column("casual_leave_allocation", sa.Integer(), server_default="10"),
        sa.Column("email_notifications_enabled", sa.Boolean(), server_default=sa.true()),
        sa.Column("timezone", sa.String(50), server_default="Asia/Kolkata"),
        sa.Column("week_start_day", sa.String(10), server_default="Monday"),
        sa.Column("overtime_enabled", sa.Boolean(), server_default=sa.false()),
        sa.Column("overtime_rate", sa.Numeric(5, 2), server_default="1.5"),
        sa.Column("updated_at", sa.TIMESTAMP(), server_default=sa.func.now()),
    )


def downgrade() -> None:
    for table in (
        "system_settings",
        "notifications",
        "audit_logs",
        "device_logs",
        "devices",
        "leave_applications",
        "leave_balances",
        "attendance",
        "users",
    ):
        op.drop_table(table)
