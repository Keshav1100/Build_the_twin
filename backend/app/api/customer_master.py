from fastapi import APIRouter

from app.schemas.customer_master import PartyView, Profile, Relation
from app.services.customer_master import profile, relate

from .staff import DB, User

router = APIRouter(prefix="/parties")


@router.get("/{id}", response_model=PartyView, response_model_exclude_unset=True)
def party(id: str, db: DB, a: User) -> dict:
    return profile(db, a, id)


@router.patch("/{id}", response_model=PartyView, response_model_exclude_unset=True)
def change(id: str, data: Profile, db: DB, a: User) -> dict:
    return profile(db, a, id, data)


@router.post("/{id}/relationships", response_model=PartyView, response_model_exclude_unset=True)
def relationship(id: str, data: Relation, db: DB, a: User) -> dict:
    return relate(db, a, id, data)
