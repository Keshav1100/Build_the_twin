from sqlalchemy import CheckConstraint, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from .base import Record, ref


class Party(Record):
    __tablename__ = "party"
    __table_args__ = (CheckConstraint("kind IN ('Individual','Organisation')"),)
    name: Mapped[str] = mapped_column(index=True)
    kind: Mapped[str]
    source: Mapped[str]
    canonical_id: Mapped[str | None] = ref("party")


class Individual(Record):
    __tablename__ = "individual_profile"
    party_id: Mapped[str] = ref("party", unique=True)
    occupation: Mapped[str | None]


class Organisation(Record):
    __tablename__ = "organisation_profile"
    party_id: Mapped[str] = ref("party", unique=True)
    entity_type: Mapped[str | None]


class Attribute(Record):
    __abstract__ = True
    party_id: Mapped[str] = ref("party")
    value: Mapped[str]
    source: Mapped[str]
    verified: Mapped[bool] = mapped_column(default=False)


class Identifier(Attribute):
    __tablename__ = "party_identifier"
    __table_args__ = (UniqueConstraint("value"),)


class Contact(Attribute):
    __tablename__ = "party_contact"


class Address(Attribute):
    __tablename__ = "party_address"


class Relationship(Record):
    __tablename__ = "party_relationship"
    __table_args__ = (
        UniqueConstraint("person_id", "organisation_id", "role"),
        CheckConstraint("person_id <> organisation_id"),
    )
    person_id: Mapped[str] = ref("party")
    organisation_id: Mapped[str] = ref("party")
    role: Mapped[str]
