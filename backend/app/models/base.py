from datetime import datetime
from typing import ClassVar
from uuid import uuid4

from sqlalchemy import DateTime, Enum, ForeignKey, MetaData, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

from app.core.config import SCHEMA

from .enums import Stage


class Base(DeclarativeBase):
    type_annotation_map: ClassVar = {Stage: Enum(Stage, schema=SCHEMA)}
    metadata = MetaData(schema=SCHEMA)


def ref(table: str, **kwargs):
    return mapped_column(
        ForeignKey(f"{SCHEMA}.{table}.id", ondelete="RESTRICT"), index=True, **kwargs
    )


class Record(Base):
    __abstract__ = True
    id: Mapped[str] = mapped_column(primary_key=True, default=lambda: uuid4().hex)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
