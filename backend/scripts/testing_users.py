"""Optional synthetic fixtures. Copy to demo-fixtures/testing_users.py to enable startup seeding."""

from datetime import UTC, datetime, timedelta

from sqlalchemy import select

from app.core.config import DEMO
from app.core.db import session
from app.models.kyc import Case
from app.schemas.kyc import Action, Checks, Evidence, Handoff
from app.schemas.staff import Actor
from app.services.kyc import act, evidence, start
from app.services.staff import actors

names = [
    "Aarav Mehta",
    "Kavya Rao",
    "Indigo Looms",
    "Rohan Kapoor",
    "Nisha Shah",
    "Vikram Joshi",
    "Nila Foods",
    "Aarav Mehta",
    "Zoya Khan",
    "Ishaan Nair",
    "Maya Bose",
    "Arjun Sen",
]


def seed(db):
    if not DEMO:
        return
    for i, name in enumerate(names):
        app = f"APP-{2481 - i}"
        if db.scalar(select(Case).where(Case.application_id == app)):
            continue
        c = start(
            db,
            actors["origin"],
            Handoff(
                application_id=app,
                user_id="customer-01" if i in (0, 5, 9) else f"fixture-{i}",
                name=name,
                kind="Organisation" if i in (2, 6) else "Individual",
                identifier=f"SIM-ID-{500 + i}",
            ),
        )
        c.created_at = datetime.now(UTC) - timedelta(hours=i * 6 + 1)
        if i in (5, 7):
            continue
        evidence(
            db,
            Actor(role="customer", id=c.user_id),
            c.id,
            Evidence(
                label="Registration certificate" if i in (2, 6) else "Identity proof",
                reference=f"SIM-DOC-{700 + i}",
            ),
        )
        if i in (0, 3, 6, 11):
            continue
        if i == 9:
            act(
                db,
                actors["maker"],
                c.id,
                Action(
                    action="Request information", reason="Please provide a clearer address proof."
                ),
            )
            continue
        checks = Checks(
            identity="Clear",
            liveness="Clear",
            authenticity="Clear",
            aml="Clear",
            sanctions="Clear",
            pep="Flagged" if i == 2 else "Clear",
            level="High" if i == 2 else "Medium" if i == 4 else "Low",
        )
        act(
            db,
            actors["maker"],
            c.id,
            Action(action="Submit", reason="Simulated evidence reviewed.", checks=checks),
        )
        if i in (8, 10):
            act(
                db,
                actors["checker"],
                c.id,
                Action(action="Approve", reason="Independent review complete."),
            )


if __name__ == "__main__":
    for db in session():
        seed(db)
