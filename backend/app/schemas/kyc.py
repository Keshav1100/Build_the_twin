from datetime import datetime
from typing import Literal

from pydantic import Field

from .customer_master import Input, Text


class Handoff(Input):
    application_id: str = Field(pattern=r"^APP-[A-Z0-9-]{3,32}$")
    user_id: Text
    name: Text
    kind: Literal["Individual", "Organisation"]
    branch: Literal["Mumbai", "Pune"] = "Mumbai"
    identifier: str = Field(pattern=r"^SIM-[A-Z0-9-]{3,40}$")


class Evidence(Input):
    label: Literal["Identity proof", "Address proof", "Registration certificate"]
    reference: str = Field(pattern=r"^SIM-[A-Z0-9-]{3,48}$")


Result = Literal["Clear", "Flagged"]


class Checks(Input):
    identity: Result
    liveness: Result
    authenticity: Result
    aml: Result
    sanctions: Result
    pep: Result
    level: Literal["Low", "Medium", "High"]


class Action(Input):
    action: Literal["Request information", "Submit", "Approve", "Return", "Reject", "Escalate"]
    reason: Text
    checks: Checks | None = None


class CaseView(Input):
    id: str
    application_id: str
    stage: str
    party_id: str | None = None
    request: str | None = None
    name: str | None = None
    kind: str | None = None
    branch: str | None = None
    maker: str | None = None
    created: datetime | None = None
    match: str | None = None
    risk: str | None = None
    documents: list[dict[str, str]] | None = None
    history: list[dict[str, str | datetime]] | None = None
    candidates: list[dict[str, str]] | None = None
    checks: dict[str, str] | None = None
