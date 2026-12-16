from uuid import uuid4

from fastapi import HTTPException
from sqlalchemy import select, update

from app.models.customer_master import Identifier, Party
from app.models.enums import Stage
from app.models.identity_resolution import Candidate, Link, Match
from app.models.kyc import Case, Decision, Document, Review, Risk, Screening, Verification

from app.models.onboarding import Opening

from .customer_master import create
from .identity_resolution import match
from .staff import allow, find, record, scope


def start(db, a, data) -> Case:
    allow(a, "origin")
    c = db.scalar(select(Case).where(Case.application_id == data.application_id))
    if c:
        if (
            any(getattr(c, k) != v for k, v in data.model_dump(exclude={"identifier"}).items())
            or db.get(Match, c.match_id).token != data.identifier
        ):
            raise HTTPException(409, "Application already submitted with different information")
        return c
    m = match(db, data)
    c = Case(
        id="KYC-" + uuid4().hex[:8].upper(),
        match_id=m.id,
        maker="maker-01" if data.branch == "Mumbai" else "maker-02",
        stage=Stage.identity,
        **data.model_dump(exclude={"identifier"}),
    )
    if m.outcome == "No match":
        p = create(db, c, m.token)
        m.resolved_id = c.party_id = p.id
        c.stage = Stage.evidence
        db.add(Link(match_id=m.id, party_id=p.id, actor=a.id, reason="New simulated party"))
    db.add(c)
    db.flush()
    record(db, c, a, "Application received", m.outcome)
    return c


def evidence(db, a, id, data) -> Case:
    allow(a, "customer")
    c = find(db, a, id, True)
    if c.stage not in (Stage.evidence, Stage.info):
        raise HTTPException(409, "Evidence is not requested")
    db.add(
        Document(
            case_id=id, actor=a.id, label=data.label, reference=data.reference, status="Received"
        )
    )
    c.stage = Stage.maker
    c.request = None
    record(db, c, a, "Evidence submitted", data.label)
    return c


def opening_evidence(db, a, id, data, *, business=False) -> None:
    allow(a, "customer")
    c = find(db, a, id, True)
    documents = {
        ("Registration certificate" if business else "Identity proof", data.identity_reference),
        ("Address proof", data.address_reference),
    }
    existing = {(doc.label, doc.reference) for doc in events(db, c, Document)}
    if documents <= existing:
        return
    if existing or c.stage not in (Stage.evidence, Stage.identity):
        raise HTTPException(409, "The initial evidence cannot be replaced")
    for label, reference in sorted(documents):
        db.add(Document(case_id=id, actor=a.id, label=label, reference=reference, status="Received"))
    if c.stage == Stage.evidence:
        c.stage = Stage.maker
    record(db, c, a, "Evidence submitted", " and ".join(sorted(label for label, _ in documents)))


def events(db, c, model):
    return list(
        db.scalars(
            select(model)
            .where(model.case_id == c.id)
            .order_by(model.created_at.desc(), model.id.desc())
        )
    )


def act(db, a, id, data) -> Case:
    maker = data.action in ("Request information", "Submit")
    allow(a, "maker" if maker else "checker")
    c = find(db, a, id, True)
    if not maker and c.maker == a.id:
        raise HTTPException(403, "Maker cannot check own case")
    if c.stage not in ((Stage.maker,) if maker else (Stage.checker, Stage.escalated)):
        raise HTTPException(409, "Action unavailable at current stage")
    meta = {"case_id": id, "actor": a.id}
    if data.action == "Request information":
        c.request = data.reason
        c.stage = Stage.info
        db.execute(
            update(Document)
            .where(Document.case_id == id, Document.status == "Received")
            .values(status="Resubmit")
        )
    elif data.action == "Submit":
        x = data.checks
        if not x or not events(db, c, Document):
            raise HTTPException(422, "Evidence and all findings required")
        high = x.level == "High" or "Flagged" in x.model_dump().values()
        db.add(
            Verification(
                **meta, identity=x.identity, liveness=x.liveness, authenticity=x.authenticity
            )
        )
        db.add(Screening(**meta, aml=x.aml, pep=x.pep, sanctions=x.sanctions))
        db.add(Risk(**meta, level=x.level, diligence="EDD" if high else "CDD"))
        db.execute(
            update(Document)
            .where(Document.case_id == id, Document.status == "Received")
            .values(status=x.authenticity)
        )
        c.stage = Stage.escalated if high else Stage.checker
    elif data.action == "Return":
        c.stage = Stage.maker
    elif data.action == "Escalate":
        if c.stage == Stage.escalated:
            raise HTTPException(409, "Already escalated")
        c.stage = Stage.escalated
    else:
        if data.action == "Approve" and (
            c.stage == Stage.escalated or events(db, c, Risk)[0].diligence == "EDD"
        ):
            raise HTTPException(409, "Enhanced review required before approval")
        c.stage = Stage.approved if data.action == "Approve" else Stage.rejected
        db.add(Decision(**meta, maker=c.maker, outcome=c.stage.value, reason=data.reason))
        if c.stage == Stage.approved:
            opening = db.scalar(select(Opening).where(Opening.case_id == c.id))
            if opening:
                opening.account_reference = "SIM-ACCT-" + opening.id.replace("-", "").upper()
            db.execute(
                update(Identifier)
                .where(
                    Identifier.party_id == c.party_id,
                    Identifier.value == db.get(Match, c.match_id).token,
                )
                .values(verified=True)
            )
    record(db, c, a, data.action, data.reason)
    return c


def opening_status(opening, case):
    if opening.account_reference:
        return "Opened (simulation)"
    if case is None:
        return "Details required"
    return "Not opened" if case.stage == Stage.rejected else "Pending KYC"


def view(db, a, c, detail=True) -> dict:
    db.flush()
    out = {
        "id": c.id,
        "application_id": c.application_id,
        "party_id": c.party_id,
        "stage": c.stage.value,
        "request": c.request,
    }
    if a.role == "origin":
        return out
    out.update(name=c.name, kind=c.kind, branch=c.branch, created=c.created_at, maker=c.maker)
    if a.role == "manager":
        return {k: v for k, v in out.items() if k not in ("name", "party_id", "request")}
    if a.role != "customer":
        m = db.get(Match, c.match_id)
        risks = events(db, c, Risk)
        out.update(match=m.outcome, risk=risks[0].level if risks else "Pending")
        if detail:
            out["candidates"] = [
                {"id": p.id, "name": p.name, "reason": x.reason}
                for x, p in db.execute(
                    select(Candidate, Party)
                    .join(Party, Party.id == Candidate.party_id)
                    .where(Candidate.match_id == m.id)
                )
            ]
            out["history"] = [
                {"actor": r.actor, "action": r.action, "reason": r.reason, "at": r.created_at}
                for r in events(db, c, Review)
            ]
            out["checks"] = {}
            for model in (Verification, Screening, Risk):
                rows = events(db, c, model)
                if rows:
                    out["checks"].update(
                        {
                            k: getattr(rows[0], k)
                            for k in model.__table__.columns.keys()  # noqa: SIM118
                            if k not in ("id", "actor", "case_id", "created_at", "updated_at")
                        }
                    )
    if a.role == "customer" and detail:
        opening = db.scalar(select(Opening).where(Opening.case_id == c.id))
        if opening:
            out["account_status"] = opening_status(opening, c)
            out["account_reference"] = opening.account_reference
    if detail:
        out["documents"] = [
            {"label": d.label, "status": d.status, "reference": "••••" + d.reference[-3:]}
            for d in events(db, c, Document)
        ]
    return out


def queue(db, a) -> list[dict]:
    allow(a, "customer", "maker", "checker", "manager", "auditor")
    return [
        view(db, a, c, False)
        for c in db.scalars(scope(a).order_by(Case.created_at.desc(), Case.id))
    ]
