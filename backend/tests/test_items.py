"""The example resource (app/routes/items.py)."""

import uuid


def test_create_list_update_delete(client):
    created = client.post("/api/items", json={"title": "  Write the README "})
    assert created.status_code == 201
    item = created.json()
    assert item["title"] == "Write the README"
    assert item["done"] is False
    assert item["done_at"] is None
    assert item["category"] is None

    page = client.get("/api/items").json()
    assert [i["id"] for i in page["items"]] == [item["id"]]
    assert page["next_cursor"] is None

    updated = client.patch(f"/api/items/{item['id']}", json={"done": True}).json()
    assert updated["done"] is True
    assert updated["done_at"] is not None
    assert updated["updated_at"] > item["updated_at"]

    assert client.delete(f"/api/items/{item['id']}").status_code == 204
    assert client.get("/api/items").json()["items"] == []


def test_pages_follow_each_other_newest_first(client):
    ids = [
        client.post("/api/items", json={"title": f"n{n}"}).json()["id"]
        for n in range(5)
    ]

    first = client.get("/api/items", params={"limit": 2}).json()
    second = client.get(
        "/api/items", params={"limit": 2, "cursor": first["next_cursor"]}
    ).json()
    last = client.get(
        "/api/items", params={"limit": 2, "cursor": second["next_cursor"]}
    ).json()

    seen = [i["id"] for p in (first, second, last) for i in p["items"]]
    assert seen == ids[::-1]
    assert last["next_cursor"] is None


def test_a_bad_cursor_is_a_422_with_its_code(client):
    res = client.get("/api/items", params={"cursor": "not-a-cursor"})
    assert res.status_code == 422
    assert res.json()["code"] == "invalid_cursor"


def test_an_item_carries_its_category(client):
    home = client.post("/api/categories", json={"name": "Home"}).json()
    item = client.post(
        "/api/items", json={"title": "Paint", "category_id": home["id"]}
    ).json()
    assert item["category"] == {"id": home["id"], "name": "Home"}
    assert client.get("/api/items").json()["items"][0]["category"]["name"] == "Home"

    # Not sent: kept. Sent as null: removed.
    kept = client.patch(f"/api/items/{item['id']}", json={"done": True}).json()
    assert kept["category"]["id"] == home["id"]
    removed = client.patch(f"/api/items/{item['id']}", json={"category_id": None})
    assert removed.json()["category"] is None


def test_deleting_a_category_keeps_its_items(client):
    work = client.post("/api/categories", json={"name": "Work"}).json()
    client.post("/api/items", json={"title": "Report", "category_id": work["id"]})

    assert client.delete(f"/api/categories/{work['id']}").status_code == 204
    [item] = client.get("/api/items").json()["items"]
    assert item["category"] is None


def test_an_unknown_category_is_refused(client):
    res = client.post(
        "/api/items", json={"title": "x", "category_id": str(uuid.uuid4())}
    )
    assert res.status_code == 422
    assert res.json()["code"] == "category_not_found"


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
