import pytest

from app.main import app
from app.schemas.staff import Actor
from app.services.staff import current

checks = dict.fromkeys(
    ["identity", "authenticity", "liveness", "aml", "pep", "sanctions"], "Clear"
) | {"level": "Low"}


@pytest.mark.parametrize("flag", [True, False])
def test_decision(call, ready, flag):
    url = ready + "/reviews"
    submit = {
        "action": "Submit",
        "reason": "Document reviewed",
        "checks": checks | {"pep": "Flagged" if flag else "Clear"},
    }
    assert call("maker", url, submit).is_success
    approve = {"action": "Approve", "reason": "Independent check"}
    app.dependency_overrides[current] = lambda: Actor(role="checker", id="maker-01")
    try:
        assert call("checker", url, approve).status_code == 403
    finally:
        app.dependency_overrides.clear()
    assert call("checker", url, approve).status_code == (409 if flag else 200)
    assert call("origin", ready).json()["stage"] == ("Escalated" if flag else "Approved")
    assert "checks" not in call("customer", ready).json()
    assert len(call("auditor", ready).json()["history"]) >= 3


def test_rework(call, ready):
    url = ready + "/reviews"
    assert (
        call("maker", url, {"action": "Request information", "reason": "Unreadable"}).json()[
            "stage"
        ]
        == "More information"
    )
    assert call(
        "customer", ready + "/documents", {"label": "Address proof", "reference": "SIM-NEW"}
    ).is_success
    assert call(
        "maker", url, {"action": "Submit", "reason": "Checked", "checks": checks}
    ).is_success
    assert (
        call("checker", url, {"action": "Return", "reason": "Review again"}).json()["stage"]
        == "In review"
    )
