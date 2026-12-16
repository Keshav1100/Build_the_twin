from sqlalchemy import UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from .base import Record, ref


class Match(Record):
    __tablename__ = "identity_match_case"
    application_id: Mapped[str] = mapped_column(unique=True)
    outcome: Mapped[str]
    resolved_id: Mapped[str | None] = ref("party")
    token: Mapped[str]


class Candidate(Record):
    __tablename__ = "identity_match_candidate"
    __table_args__ = (UniqueConstraint("match_id", "party_id"),)
    match_id: Mapped[str] = ref("identity_match_case")
    party_id: Mapped[str] = ref("party")
    reason: Mapped[str]


class Link(Record):
    __tablename__ = "party_link_merge_history"
    match_id: Mapped[str] = ref("identity_match_case")
    party_id: Mapped[str] = ref("party")
    previous_id: Mapped[str | None] = ref("party")
    actor: Mapped[str]
    reason: Mapped[str]
