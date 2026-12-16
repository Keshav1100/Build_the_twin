from sqlalchemy import inspect

from app.core.db import engine
from app.models import Base


def test_health(call):
    assert call("", "health").json() == {"status": "ok"}
    assert call("", "kyc-cases").status_code == 401
    assert not inspect(engine).get_table_names(schema="public")
    assert len(Base.metadata.tables) == 17
    assert all(t.schema == "customer_kyc" for t in Base.metadata.tables.values())
