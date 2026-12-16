from enum import StrEnum


class Stage(StrEnum):
    evidence = "Evidence needed"
    identity = "Identity review"
    maker = "In review"
    info = "More information"
    checker = "Checker review"
    escalated = "Escalated"
    approved = "Approved"
    rejected = "Rejected"
