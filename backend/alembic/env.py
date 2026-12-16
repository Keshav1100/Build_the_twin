from alembic import context
from sqlalchemy.schema import CreateSchema
from app.core.config import SCHEMA
from app.core.db import engine
from app.models import Base


def include(name, kind, parent):
    if kind == "schema":
        return name == SCHEMA
    return parent.get("schema_name", SCHEMA) == SCHEMA


with engine.begin() as connection:
    connection.execute(CreateSchema(SCHEMA, if_not_exists=True))
    context.configure(
        connection=connection,
        target_metadata=Base.metadata,
        include_schemas=True,
        include_name=include,
        version_table_schema=SCHEMA,
    )
    with context.begin_transaction():
        context.run_migrations()
