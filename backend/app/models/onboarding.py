from sqlalchemy import CheckConstraint
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from .base import Record, ref


COMMUNICATION_ADDRESS_CHECK = """(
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


class Opening(Record):
    __tablename__ = "account_opening"
    __table_args__ = (
        CheckConstraint("(case_id IS NULL) = (details IS NULL)", name="opening_details_and_case"),
        CheckConstraint("account_reference IS NULL OR case_id IS NOT NULL", name="opening_has_case"),
        CheckConstraint(COMMUNICATION_ADDRESS_CHECK, name="opening_communication_address"),
    )
    user_id: Mapped[str] = mapped_column(index=True)
    case_id: Mapped[str | None] = ref("kyc_case", unique=True)
    details: Mapped[dict | None] = mapped_column(JSONB(none_as_null=True))
    account_reference: Mapped[str | None] = mapped_column(unique=True)
