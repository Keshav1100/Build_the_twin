from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.db import session

router = APIRouter()


@router.get("/health")
def health(db: Annotated[Session, Depends(session)]) -> dict[str, str]:
    db.connection().exec_driver_sql("SELECT 1")
    return {"status": "ok"}
