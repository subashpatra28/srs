"""add manager assignment to users

Revision ID: b27c6d8e1f55
Revises: a19f5b7c2e44
"""
from alembic import op
import sqlalchemy as sa

revision = "b27c6d8e1f55"
down_revision = "a19f5b7c2e44"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("manager_id", sa.Integer(), nullable=True))
    op.create_foreign_key("fk_users_manager_id", "users", "users", ["manager_id"], ["id"], ondelete="SET NULL")


def downgrade() -> None:
    op.drop_constraint("fk_users_manager_id", "users", type_="foreignkey")
    op.drop_column("users", "manager_id")
