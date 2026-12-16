from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture
def call():
    with TestClient(app) as client:

        def request(role, path="", data=None, method=None):
            return client.request(
                method or ("POST" if data is not None else "GET"),
                "/customers/v1/" + path,
                headers={"X-Demo-Actor": role},
                json=data,
            )

        yield request


@pytest.fixture
def data():
    n = uuid4().hex[:9].upper()
    return {
        "name": "Fixture" + n + " Rao",
        "application_id": "APP-" + n,
        "user_id": "customer-01",
        "identifier": "SIM-" + n,
        "kind": "Individual",
    }


@pytest.fixture
def case(call, data):
    result = call("origin", "kyc-cases", data)
    assert result.status_code == 200, result.text
    return result.json()


@pytest.fixture
def ready(call, case):
    path = "kyc-cases/" + case["id"]
    assert call(
        "customer", path + "/documents", {"label": "Identity proof", "reference": "SIM-FILE"}
    ).is_success
    return path
