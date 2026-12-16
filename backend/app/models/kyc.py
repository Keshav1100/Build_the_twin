from sqlalchemy import CheckConstraint
from sqlalchemy.orm import Mapped, mapped_column

from .base import Record, ref
from .enums import Stage


class Case(Record):
    __tablename__ = "kyc_case"
    application_id: Mapped[str] = mapped_column(unique=True)
    user_id: Mapped[str] = mapped_column(index=True)
    party_id: Mapped[str | None] = ref("party")
    match_id: Mapped[str] = ref("identity_match_case", unique=True)
    name: Mapped[str]
    kind: Mapped[str]
    branch: Mapped[str] = mapped_column(index=True)
    maker: Mapped[str]
    stage: Mapped[Stage] = mapped_column(index=True)
    request: Mapped[str | None]


class Event(Record):
    __abstract__ = True
    case_id: Mapped[str] = ref("kyc_case")
    actor: Mapped[str]


class Document(Event):
    __tablename__ = "kyc_document"
    label: Mapped[str]
    reference: Mapped[str]
    status: Mapped[str]


class Verification(Event):
    __tablename__ = "verification_check"
    identity: Mapped[str]
    liveness: Mapped[str]
    authenticity: Mapped[str]


class Screening(Event):
    __tablename__ = "screening_result"
    aml: Mapped[str]
    pep: Mapped[str]
    sanctions: Mapped[str]


class Risk(Event):
    __tablename__ = "risk_assessment"
    level: Mapped[str]
    diligence: Mapped[str]


class Review(Event):
    __tablename__ = "kyc_review_task"
    action: Mapped[str]
    reason: Mapped[str]
    stage: Mapped[Stage]


class Decision(Event):
    __tablename__ = "kyc_decision"
    __table_args__ = (
        CheckConstraint("actor <> maker"),
        CheckConstraint("outcome IN ('Approved','Rejected')"),
    )
    maker: Mapped[str]
    outcome: Mapped[str]
    reason: Mapped[str]
