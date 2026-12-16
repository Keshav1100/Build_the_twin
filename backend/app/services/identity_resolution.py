from fastapi import HTTPException
from sqlalchemy import func, or_, select

from app.models.customer_master import Identifier, Party
from app.models.enums import Stage
from app.models.identity_resolution import Candidate, Link, Match
from app.models.kyc import Document

from .customer_master import create
from .staff import allow, find, record


def match(db, data) -> Match:
    first = data.name.lower().split()[0]
    rows = db.execute(
        select(Party, Identifier.value)
        .join(Identifier, Party.id == Identifier.party_id)
        .where(
            Party.canonical_id.is_(None),
            or_(
                Identifier.value == data.identifier,
                func.lower(Party.name) == data.name.lower(),
                func.split_part(func.lower(Party.name), " ", 1) == first,
            ),
        )
    ).all()
    reasons = {}
    for p, value in rows:
        if value == data.identifier:
            reasons[p.id] = (
                "Exact"
                if p.kind == data.kind and p.name.casefold() == data.name.casefold()
                else "Conflicting identifier"
            )
        elif p.kind == data.kind:
            reasons.setdefault(
                p.id, "Possible" if p.name.casefold() == data.name.casefold() else "Weak"
            )
    outcome = "Ambiguous" if len(reasons) > 1 else next(iter(reasons.values()), "No match")
    m = Match(application_id=data.application_id, token=data.identifier, outcome=outcome)
    db.add(m)
    db.flush()
    for pid, reason in reasons.items():
        db.add(Candidate(match_id=m.id, party_id=pid, reason=reason))
    return m


def resolve(db, a, id, data):
    allow(a, "checker")
    c = find(db, a, id, True)
    if c.stage != Stage.identity or c.maker == a.id:
        raise HTTPException(409, "Independent identity review required")
    m = db.get(Match, c.match_id)
    if data.party_id:
        candidate = db.scalar(
            select(Candidate).where(Candidate.match_id == m.id, Candidate.party_id == data.party_id)
        )
        if not candidate or candidate.reason == "Conflicting identifier":
            raise HTTPException(409, "Unconfirmed candidate")
        p = db.get(Party, data.party_id)
        if db.scalar(
            select(Identifier).where(Identifier.value == m.token, Identifier.party_id != p.id)
        ):
            raise HTTPException(409, "Resolve conflicting identifier first")
    else:
        if db.scalar(select(Identifier).where(Identifier.value == m.token)):
            raise HTTPException(409, "Identifier already exists")
        p = create(db, c, m.token)
    c.party_id = m.resolved_id = p.id
    db.add(Link(match_id=m.id, party_id=p.id, actor=a.id, reason=data.reason))
    has_evidence = db.scalar(select(Document.id).where(Document.case_id == c.id).limit(1))
    c.stage = Stage.maker if has_evidence else Stage.evidence
    record(db, c, a, "Identity linked", data.reason)
    return c
