"""The application shell (app/main.py): health, errors, security headers and
the frontend served with its single-page fallback."""

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app import main


def test_health(client):
    res = client.get("/api/health")
    assert res.json() == {"status": "ok"}
    assert res.headers["cache-control"] == "no-store"
    assert res.headers["x-request-id"]


def test_security_headers(client):
    res = client.get("/api/health")
    assert "default-src 'self'" in res.headers["content-security-policy"]
    assert res.headers["x-frame-options"] == "DENY"
    assert res.headers["x-content-type-options"] == "nosniff"


def test_unknown_route_answers_the_error_shape(client):
    body = client.get("/api/nothing-here").json()
    assert body["code"] == "not_found"
    assert body["request_id"]


def test_cross_origin_writes_are_refused(client):
    res = client.post(
        "/api/items", json={"title": "x"}, headers={"origin": "https://evil.test"}
    )
    assert res.status_code == 403
    assert res.json()["code"] == "origin_not_allowed"


def test_frontend_is_served_with_spa_fallback_and_cache_headers(tmp_path):
    (tmp_path / "index.html").write_text("<!doctype html><title>App</title>")
    (tmp_path / "assets").mkdir()
    (tmp_path / "assets" / "index-abc123.js").write_text("console.log(1)")
    web_app = FastAPI()
    web_app.middleware("http")(main.check_origin)
    main.serve_frontend(web_app, tmp_path)
    web = TestClient(web_app)

    asset = web.get("/assets/index-abc123.js")
    assert asset.text == "console.log(1)"
    assert asset.headers["cache-control"] == "public, max-age=31536000, immutable"

    page = web.get("/some/page", headers={"accept": "text/html"})
    assert "<title>App</title>" in page.text
    assert page.headers["cache-control"] == "no-cache"


def test_inline_script_hashes():
    html = "<script>let a = 1</script><script src='/x.js'></script>"
    assert len(main.inline_script_hashes(html)) == 1
