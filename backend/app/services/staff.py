import json
import logging

from fastapi import Header, HTTPException
from sqlalchemy import select

from app.core.config import DEMO
from app.models.kyc import Case, Review
from app.schemas.staff import Actor

# Local fixtures only. Production must replace this dependency with gateway validation.
actors = {
    r: Actor(role=r, id=r + "-01")
    for r in ("maker", "checker", "auditor", "manager", "customer", "origin")
}


def current(x_demo_actor: str = Header("")) -> Actor:
    if not DEMO or x_demo_actor not in actors:
        raise HTTPException(401, "Gateway identity required")
    return actors[x_demo_actor]


def allow(a: Actor, *roles: str) -> None:
    if a.role not in roles:
        raise HTTPException(403, "Access denied")


def scope(a: Actor):
    q = select(Case)
    if a.role == "customer":
        return q.where(Case.user_id == a.id)
    if a.role == "maker":
        return q.where(Case.maker == a.id, Case.branch == a.branch)
    if a.role in ("checker", "manager"):
        return q.where(Case.branch == a.branch)
    return q


def find(db, a: Actor, id: str, lock=False) -> Case:
    q = scope(a).where(Case.id == id)
    c = db.scalar(q.with_for_update() if lock else q)
    if not c:
        raise HTTPException(404, "Case unavailable")
    return c


def audit(actor: str, action: str) -> None:
    logging.getLogger("uvicorn.error").info(
        json.dumps({"demo": True, "actor": actor, "action": action})
    )


def record(db, c: Case, a: Actor, action: str, reason: str) -> None:
    db.add(Review(case_id=c.id, actor=a.id, action=action, reason=reason, stage=c.stage))
    audit(a.id, action)
