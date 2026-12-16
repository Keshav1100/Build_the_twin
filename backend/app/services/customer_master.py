from uuid import uuid4

from fastapi import HTTPException
from sqlalchemy import select

from app.models.customer_master import (
    Address,
    Contact,
    Identifier,
    Individual,
    Organisation,
    Party,
    Relationship,
)

from .staff import allow, audit, scope


def create(db, c, token: str) -> Party:
    p = Party(
        id="PTY-" + uuid4().hex[:12].upper(), kind=c.kind, name=c.name, source=c.application_id
    )
    db.add(p)
    db.flush()
    model = Individual if p.kind == "Individual" else Organisation
    db.add(model(party_id=p.id))
    db.add(Identifier(party_id=p.id, value=token, source=c.application_id))
    return p


def accessible(db, a, id: str) -> Party:
    allow(a, "maker", "checker", "auditor")
    from app.models.kyc import Case

    if not db.scalar(scope(a).where(Case.party_id == id)):
        raise HTTPException(404, "Party unavailable")
    return db.get(Party, id)


def profile(db, a, id: str, change=None) -> dict:
    p = accessible(db, a, id)
    model, field = (
        (Individual, "occupation") if p.kind == "Individual" else (Organisation, "entity_type")
    )
    row = db.scalar(select(model).where(model.party_id == id))
    if change:
        allow(a, "checker")
        if change.detail:
            setattr(row, field, change.detail)
        for m, v in [(Contact, change.contact), (Address, change.address)]:
            if v:
                db.add(m(party_id=id, value=v, source=a.id))
        audit(a.id, "Profile updated")
    result = {"id": id, "name": p.name, "kind": p.kind, "detail": getattr(row, field)}
    for m in (Contact, Address, Identifier):
        result[m.__tablename__] = [
            {"value": "••••" + x.value[-3:], "verified": x.verified, "source": x.source}
            for x in db.scalars(select(m).where(m.party_id == id))
        ]
    result["relationships"] = [
        {"person_id": x.person_id, "role": x.role}
        for x in db.scalars(select(Relationship).where(Relationship.organisation_id == id))
    ]
    return result


def relate(db, a, id, data) -> dict:
    allow(a, "checker")
    if (
        accessible(db, a, id).kind != "Organisation"
        or accessible(db, a, data.person_id).kind != "Individual"
    ):
        raise HTTPException(422, "Select a person and an organisation")
    db.add(Relationship(organisation_id=id, **data.model_dump()))
    audit(a.id, "Relationship recorded")
    return profile(db, a, id)
