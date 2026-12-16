from fastapi import APIRouter

from app.schemas.identity_resolution import Resolution
from app.schemas.kyc import CaseView
from app.services.identity_resolution import resolve
from app.services.kyc import view

from .staff import DB, User

router = APIRouter()


@router.post(
    "/identity-match-cases/{id}/resolve", response_model=CaseView, response_model_exclude_unset=True
)
def resolution(id: str, data: Resolution, db: DB, a: User) -> dict:
    return view(db, a, resolve(db, a, id, data))
