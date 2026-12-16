def test_link(call, data, case):
    other = call(
        "origin", "kyc-cases", data | {"application_id": data["application_id"] + "A"}
    ).json()
    assert other["stage"] == "Identity review" and other["party_id"] is None
    path = "identity-match-cases/" + other["id"] + "/resolve"
    assert call("checker", path, {"reason": "Create duplicate"}).status_code == 409
    linked = call(
        "checker", path, {"reason": "Confirmed reference", "party_id": case["party_id"]}
    ).json()
    assert linked["party_id"] == case["party_id"] and linked["stage"] == "Evidence needed"


def test_ambiguous(call, data, case):
    for suffix in ["A", "B"]:
        c = call(
            "origin",
            "kyc-cases",
            data
            | {
                "application_id": data["application_id"] + suffix,
                "identifier": data["identifier"] + suffix,
            },
        ).json()
        view = call("checker", "kyc-cases/" + c["id"]).json()
        if suffix == "A":
            assert view["match"] == "Possible"
            assert call(
                "checker",
                "identity-match-cases/" + c["id"] + "/resolve",
                {"reason": "Distinct people"},
            ).is_success
        else:
            assert view["match"] == "Ambiguous" and len(view["candidates"]) == 2
