from .customer_master import Input, Text


class Resolution(Input):
    party_id: Text | None = None
    reason: Text
