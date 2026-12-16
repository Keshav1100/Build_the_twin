from fastapi import APIRouter

from app.schemas.kyc import Action, CaseView, Evidence, Handoff
from app.services import kyc
from app.services.staff import find

from .staff import DB, User

router = APIRouter(prefix="/kyc-cases")


@router.post("", response_model=CaseView, response_model_exclude_unset=True)
def start(data: Handoff, db: DB, a: User) -> dict:
    return kyc.view(db, a, kyc.start(db, a, data))


@router.get("/{id}", response_model=CaseView, response_model_exclude_unset=True)
def case(id: str, db: DB, a: User) -> dict:
    return kyc.view(db, a, find(db, a, id))


@router.post("/{id}/documents", response_model=CaseView, response_model_exclude_unset=True)
def upload(id: str, data: Evidence, db: DB, a: User) -> dict:
    return kyc.view(db, a, kyc.evidence(db, a, id, data))


@router.post("/{id}/reviews", response_model=CaseView, response_model_exclude_unset=True)
def review(id: str, data: Action, db: DB, a: User) -> dict:
    return kyc.view(db, a, kyc.act(db, a, id, data))
