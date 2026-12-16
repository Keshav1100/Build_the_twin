from typing import Literal

from pydantic import BaseModel


class Actor(BaseModel):
    id: str
    role: Literal["maker", "checker", "auditor", "manager", "customer", "origin"]
    branch: str = "Mumbai"
