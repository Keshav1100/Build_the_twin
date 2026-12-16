def test_scope(call, data, ready):
    for actor in ["manager", "customer", "auditor", "origin"]:
        assert (
            call(
                actor, ready + "/reviews", {"action": "Approve", "reason": "Invalid authority"}
            ).status_code
            == 403
        )
    assert "documents" not in call("manager", ready).json()
    data.update(
        branch="Pune",
        application_id=data["application_id"] + "P",
        identifier=data["identifier"] + "P",
        user_id="other",
    )
    p = "kyc-cases/" + call("origin", "kyc-cases", data).json()["id"]
    for actor in ["customer", "maker", "checker", "manager"]:
        assert call(actor, p).status_code == 404


def test_disabled_provider(monkeypatch, call):
    monkeypatch.setattr("app.services.staff.DEMO", False)
    assert call("maker", "kyc-cases").status_code == 401
