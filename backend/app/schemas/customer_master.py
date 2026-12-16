from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, StringConstraints

Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=160)]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Profile(Input):
    detail: Text | None = None
    contact: Text | None = None
    address: Text | None = None


class Relation(Input):
    person_id: Text
    role: Literal["Director", "Beneficial owner", "UBO", "Signatory"]


class Masked(Input):
    value: str
    verified: bool
    source: str


class PartyView(Input):
    id: str
    name: str
    kind: str
    detail: str | None
    party_identifier: list[Masked]
    party_address: list[Masked]
    party_contact: list[Masked]
    relationships: list[Relation]
