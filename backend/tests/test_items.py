"""The example resource (app/routes/items.py)."""

import uuid


def test_create_list_update_delete(client):
    created = client.post("/api/items", json={"title": "  Write the README "})
    assert created.status_code == 201
    item = created.json()
    assert item["title"] == "Write the README"
    assert item["done"] is False

    assert [i["id"] for i in client.get("/api/items").json()] == [item["id"]]

    updated = client.patch(f"/api/items/{item['id']}", json={"done": True})
    assert updated.json()["done"] is True

    assert client.delete(f"/api/items/{item['id']}").status_code == 204
    assert client.get("/api/items").json() == []


def test_unknown_item_is_a_404_with_its_code(client):
    res = client.patch(f"/api/items/{uuid.uuid4()}", json={"done": True})
    assert res.status_code == 404
    assert res.json()["code"] == "item_not_found"


def test_invalid_input_lists_the_fields(client):
    res = client.post("/api/items", json={"title": ""})
    assert res.status_code == 422
    body = res.json()
    assert body["code"] == "invalid_input"
    assert body["errors"][0]["field"] == "title"
    assert body["errors"][0]["code"] == "string_too_short"
