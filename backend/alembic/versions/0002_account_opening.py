"""Group 1 retail account opening and application details."""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None
SCHEMA = "customer_kyc"


def upgrade() -> None:
    op.create_table(
        "account_opening",
        sa.Column("id", sa.String(), primary_key=True),
        sa.Column("user_id", sa.String(), nullable=False),
        sa.Column("case_id", sa.String()),
        sa.Column("details", postgresql.JSONB(none_as_null=True)),
        sa.Column("account_reference", sa.String(), unique=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["case_id"], [f"{SCHEMA}.kyc_case.id"], ondelete="RESTRICT"),
        sa.CheckConstraint("(case_id IS NULL) = (details IS NULL)", name="opening_details_and_case"),
        sa.CheckConstraint("account_reference IS NULL OR case_id IS NOT NULL", name="opening_has_case"),
        schema=SCHEMA,
    )
    for column in ("user_id", "case_id"):
        op.create_index(
            f"ix_{SCHEMA}_account_opening_{column}", "account_opening", [column],
            unique=column == "case_id", schema=SCHEMA,
        )


def downgrade() -> None:
    op.drop_table("account_opening", schema=SCHEMA)
