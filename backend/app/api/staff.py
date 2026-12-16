from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.db import session
from app.schemas.kyc import CaseView
from app.schemas.staff import Actor
from app.services.kyc import queue
from app.services.staff import current

DB = Annotated[Session, Depends(session, scope="function")]
User = Annotated[Actor, Depends(current)]
router = APIRouter()


@router.get("/kyc-cases", response_model=list[CaseView], response_model_exclude_unset=True)
def cases(db: DB, a: User) -> list[dict]:
    return queue(db, a)
