from uuid import UUID

from fastapi import APIRouter, HTTPException
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert

from app.models.kyc import Case
from app.models.onboarding import Opening
from app.schemas.kyc import Handoff
from app.schemas.onboarding import BusinessSubmission, OpeningSubmission, OpeningView, StartOpening
from app.schemas.staff import Actor
from app.services import kyc
from app.services.staff import allow

from .staff import DB, User

router = APIRouter(prefix="/account-openings")


def owned(db, actor, id, *, lock=False):
    allow(actor, "customer")
    query = select(Opening).where(Opening.id == str(id), Opening.user_id == actor.id)
    opening = db.scalar(query.with_for_update() if lock else query)
    if opening is None:
        raise HTTPException(404, "Account opening unavailable")
    return opening


def view(db, opening):
    case = db.get(Case, opening.case_id) if opening.case_id else None
    return OpeningView(
        id=opening.id,
        case_id=opening.case_id,
        kyc_status=case.stage.value if case else None,
        account_status=kyc.opening_status(opening, case),
        account_reference=opening.account_reference,
    )


@router.post("", response_model=OpeningView)
def start(data: StartOpening, db: DB, a: User):
    allow(a, "customer")
    db.execute(
        insert(Opening).values(id=str(data.request_id), user_id=a.id)
        .on_conflict_do_nothing(index_elements=["id"])
    )
    return view(db, owned(db, a, data.request_id))


@router.get("/{id}", response_model=OpeningView)
def status(id: UUID, db: DB, a: User):
    return view(db, owned(db, a, id))


@router.post("/{id}/details", response_model=OpeningView)
def submit(id: UUID, data: OpeningSubmission | BusinessSubmission, db: DB, a: User):
    opening = owned(db, a, id, lock=True)
    details = data.model_dump(
        mode="json", exclude={"documents", "aadhaar_number", "pan_number", "simulated_identifier"}
    )
    if data.aadhaar_number and data.pan_number:
        details["aadhaar_last4"] = data.aadhaar_number[-4:]
        details["pan_last4"] = data.pan_number[-4:]
    elif not opening.case_id:
        raise HTTPException(422, "Enter both Aadhaar and PAN")
    elif data.simulated_identifier:
        details["simulated_identifier"] = data.simulated_identifier
    business = isinstance(data, BusinessSubmission)
    if opening.case_id:
        stored = opening.details
        if "communication_address" not in stored:
            # Normalise old snapshots for replay without rewriting what the customer submitted.
            schema = BusinessSubmission if stored.get("kind") == "Organisation" else OpeningSubmission
            stored = schema.model_validate(stored).model_dump(
                mode="json", exclude={"documents", "aadhaar_number", "pan_number"}
            )
        if stored != details:
            raise HTTPException(409, "Details have already been submitted for this application")
        if data.documents:
            kyc.opening_evidence(db, a, opening.case_id, data.documents, business=business)
        return view(db, opening)

    case = kyc.start(
        db, Actor(role="origin", id="group1-onboarding"),
        Handoff(
            application_id="APP-" + id.hex.upper(), user_id=a.id,
            name=data.legal_name if business else data.full_name,
            kind=data.kind, branch=data.branch,
            identifier="SIM-" + id.hex.upper(),
        ),
    )
    opening.case_id = case.id
    opening.details = details
    if data.documents:
        kyc.opening_evidence(db, a, case.id, data.documents, business=business)
    return view(db, opening)
