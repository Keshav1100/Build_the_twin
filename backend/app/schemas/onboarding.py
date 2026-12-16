from datetime import date
from typing import Literal, Self
from uuid import UUID

from pydantic import Field, field_validator, model_validator

from .customer_master import Input, Text
from .kyc import EvidencePair


class StartOpening(Input):
    request_id: UUID


class ApplicationAddress(Input):
    line1: Text
    line2: Text | None = None
    city: Text
    state: Text
    pin_code: str = Field(pattern=r"^[1-9][0-9]{5}$")


class Applicant(Input):
    email: str = Field(max_length=160, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
    mobile: str = Field(pattern=r"^\+91[6-9][0-9]{9}$")
    address: ApplicationAddress
    communication_same_as_primary: bool = True
    communication_address: ApplicationAddress | None = None
    branch: Literal["Mumbai"] = "Mumbai"
    aadhaar_number: str | None = Field(default=None, pattern=r"^[0-9]{12}$", repr=False)
    pan_number: str | None = Field(default=None, pattern=r"^[A-Z]{5}[0-9]{4}[A-Z]$", repr=False)
    # Used when retrying a submission created before Aadhaar and PAN were added.
    simulated_identifier: str | None = Field(default=None, pattern=r"^SIM-[A-Z0-9-]{3,40}$")
    documents: EvidencePair | None = None

    @model_validator(mode="after")
    def resolve_communication_address(self) -> Self:
        if (self.aadhaar_number is None) != (self.pan_number is None):
            raise ValueError("Enter both Aadhaar and PAN")
        if self.communication_same_as_primary:
            if self.communication_address is not None and self.communication_address != self.address:
                raise ValueError("The communication address must match the primary address")
            self.communication_address = self.address
        elif self.communication_address is None:
            raise ValueError("Enter a communication address or select same as primary")
        return self


class OpeningSubmission(Applicant):
    kind: Literal["Individual"] = "Individual"
    product: Literal["Savings", "Salary"] = "Savings"
    full_name: Text
    date_of_birth: date
    gender: Literal["Woman", "Man", "Non-binary", "Other", "Prefer not to say"]
    occupation: Text
    nationality: Text | None = None
    employer: Text | None = Field(default=None, validate_default=True)

    @field_validator("date_of_birth")
    @classmethod
    def valid_date(cls, value: date) -> date:
        if not date(1900, 1, 1) <= value < date.today():
            raise ValueError("Enter a valid past date of birth")
        return value

    @field_validator("employer")
    @classmethod
    def salary_employer(cls, value, info):
        if info.data.get("product") == "Salary" and not value:
            raise ValueError("Enter the employer for a salary account")
        return value


class BusinessSubmission(Applicant):
    kind: Literal["Organisation"]
    product: Literal["Current"]
    legal_name: Text
    trade_name: Text | None = None
    entity_type: Literal[
        "Private Limited Company", "Public Limited Company", "LLP",
        "Partnership Firm", "Sole Proprietorship", "Other Registered Entity",
    ]
    registration_number: Text
    industry: Text
    signatory_name: Text
    signatory_role: Literal["Director", "Partner", "Proprietor", "Authorised signatory"]


class OpeningView(Input):
    id: UUID
    case_id: str | None
    kyc_status: str | None
    account_status: Literal["Details required", "Pending KYC", "Opened (simulation)", "Not opened"]
    account_reference: str | None
