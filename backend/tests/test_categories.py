"""The example's second resource (app/routes/categories.py)."""

import uuid


def test_create_list_delete(client):
    created = client.post("/api/categories", json={"name": " Work "})
    assert created.status_code == 201
    client.post("/api/categories", json={"name": "Home"})

    names = [c["name"] for c in client.get("/api/categories").json()]
    assert names == ["Home", "Work"]

    category_id = created.json()["id"]
    assert client.delete(f"/api/categories/{category_id}").status_code == 204
    assert [c["name"] for c in client.get("/api/categories").json()] == ["Home"]


def test_a_name_is_taken_once(client):
    client.post("/api/categories", json={"name": "Work"})
    res = client.post("/api/categories", json={"name": "Work"})
    assert res.status_code == 409
    assert res.json()["code"] == "category_exists"
    assert res.json()["params"] == {"name": "Work"}


def test_unknown_category_is_a_404_with_its_code(client):
    res = client.delete(f"/api/categories/{uuid.uuid4()}")
    assert res.status_code == 404
    assert res.json()["code"] == "category_not_found"
