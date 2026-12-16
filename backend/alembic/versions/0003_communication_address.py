"""Validate communication addresses in account opening snapshots."""

from alembic import op

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None

CONSTRAINT = "opening_communication_address"
CHECK = """(
    NOT (details ? 'communication_address' OR details ? 'communication_same_as_primary')
    OR COALESCE(
        jsonb_typeof(details -> 'communication_address') = 'object'
        AND jsonb_typeof(details -> 'address') = 'object'
        AND jsonb_typeof(details -> 'communication_same_as_primary') = 'boolean'
        AND (
            details -> 'communication_same_as_primary' = 'false'::jsonb
            OR details -> 'communication_address' = details -> 'address'
        ),
        false
    )
)"""


def upgrade() -> None:
    op.create_check_constraint(CONSTRAINT, "account_opening", CHECK, schema="customer_kyc")


def downgrade() -> None:
    op.drop_constraint(CONSTRAINT, "account_opening", schema="customer_kyc", type_="check")
