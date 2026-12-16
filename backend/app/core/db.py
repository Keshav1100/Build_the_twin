from collections.abc import Iterator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.core.config import URL_DB

engine = create_engine(URL_DB, pool_pre_ping=True)


def session() -> Iterator[Session]:
    with Session(engine, expire_on_commit=False) as db, db.begin():
        yield db
