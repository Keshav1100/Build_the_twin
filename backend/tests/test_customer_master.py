def test_party(call, case, data):
    path = "parties/" + case["party_id"]
    assert call("origin", "kyc-cases", data).json() == case
    assert call("origin", "kyc-cases", data | {"name": "Another name"}).status_code == 409
    assert call("auditor", path, {"detail": "Teacher"}, "PATCH").status_code == 403
    p = call("checker", path, {"detail": "Teacher", "contact": "SIM-12345"}, "PATCH").json()
    assert p["detail"] == "Teacher" and p["party_contact"][0]["value"] == "••••345"
    org = call(
        "origin",
        "kyc-cases",
        data
        | {
            "kind": "Organisation",
            "name": "Company" + data["name"],
            "application_id": data["application_id"] + "A",
            "identifier": data["identifier"] + "A",
        },
    ).json()
    relation = "parties/" + org["party_id"] + "/relationships"
    body = {"person_id": case["party_id"], "role": "UBO"}
    assert call("checker", relation, body).json()["relationships"] == [body]
    assert call("checker", relation, body).status_code == 409
