import contextlib
import secrets
from collections.abc import AsyncGenerator
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app.core import errors
from app.core.config import DEV_SECRET_KEY, settings
from app.core.db import create_engine, create_sessionmaker
from app.core.logs import keep_query_strings_out_of_logs
from app.core.middleware import (
    ProxyClientMiddleware,
    SecurityHeadersMiddleware,
    inline_script_hashes,
)
from app.routes import categories, health, items

MIN_SECRET_KEY_LENGTH = 32
UNSAFE_METHODS = {"POST", "PUT", "PATCH", "DELETE"}


def check_settings() -> None:
    """In production (HTTPS), refuse to start with a weak SECRET_KEY."""
    if not settings.production:
        return
    if (
        settings.secret_key == DEV_SECRET_KEY
        or len(settings.secret_key) < MIN_SECRET_KEY_LENGTH
    ):
        raise RuntimeError(
            f"SECRET_KEY must be set to a long random value "
            f"({MIN_SECRET_KEY_LENGTH} characters at least)"
        )


@contextlib.asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None]:
    # Uvicorn has set its loggers up by now.
    keep_query_strings_out_of_logs()
    check_settings()
    # Created here, inside the server's event loop, and disposed on shutdown.
    engine = create_engine(settings.database_url)
    app.state.sessionmaker = create_sessionmaker(engine)
    try:
        yield
    finally:
        await engine.dispose()


# The interactive documentation only in development.
app = FastAPI(
    title=settings.app_name,
    lifespan=lifespan,
    docs_url=None if settings.production else "/docs",
    redoc_url=None,
    openapi_url=None if settings.production else "/openapi.json",
)
for routes in (health, categories, items):
    app.include_router(routes.router)

errors.install(app)


@app.middleware("http")
async def check_origin(request: Request, call_next):
    """Refuse state-changing requests sent by another site (CSRF).

    Browsers always send Origin on such requests. Requests without Origin
    (scripts, tests) carry no cookie from a victim's browser, so they are
    let through. Also gives each request a reference, in the logs and on
    every answer, and sets the cache headers.
    """
    incoming = request.headers.get("x-request-id", "")
    request_id = incoming[:64] if incoming.isascii() and incoming else ""
    request.state.request_id = request_id or secrets.token_hex(6)
    origin = request.headers.get("origin")
    if (
        request.method in UNSAFE_METHODS
        and request.url.path.startswith("/api/")
        and origin
        and origin.rstrip("/") != settings.public_origin
    ):
        return JSONResponse(
            errors.error_body(
                request, "origin_not_allowed", "Cross-origin request refused."
            ),
            status_code=403,
        )
    response = await call_next(request)
    response.headers.setdefault("X-Request-ID", request.state.request_id)
    if request.url.path.startswith("/api/"):
        # TanStack Query is the cache: API answers are never stored.
        response.headers.setdefault("Cache-Control", "no-store")
    elif request.url.path.startswith("/assets/") and response.status_code == 200:
        # Vite's build output: each name carries a hash of its content, so a
        # file never changes under its name. Kept a year, never revalidated.
        response.headers.setdefault(
            "Cache-Control", "public, max-age=31536000, immutable"
        )
    elif response.headers.get("content-type", "").startswith("text/html"):
        # The page that names those files: checked at each load, so a
        # deployment is picked up at once (a 304 when nothing changed).
        response.headers.setdefault("Cache-Control", "no-cache")
    return response


def serve_frontend(app: FastAPI, directory: Path) -> None:
    """The built single-page app, after every other route: a missing file is
    a 404, except for a page the browser navigates to, which gets index.html
    (the frontend's router takes it from there)."""
    app.frontend("/", directory=directory, fallback="index.html", check_dir=True)


def script_hashes(directory: Path | None) -> list[str]:
    """The built page's inline script (its first paint), allowed by its hash."""
    page = directory / "index.html" if directory else None
    if page is None or not page.is_file():
        return []
    return inline_script_hashes(page.read_text(encoding="utf-8"))


if settings.frontend_dist and settings.frontend_dist.is_dir():
    serve_frontend(app, settings.frontend_dist)

app.add_middleware(
    SecurityHeadersMiddleware, script_hashes=script_hashes(settings.frontend_dist)
)
# Outermost: everything inside sees the client's real address.
app.add_middleware(ProxyClientMiddleware)
