"""The API's errors: one JSON shape, in English, with a stable code.

Every error answer reads::

    {
        "code": "item_not_found",
        "detail": "Item not found.",
        "params": {...},
        "request_id": "a3f464e4381c",
    }

`code` is the contract: the frontend turns it into a sentence in the member's
language, filled with `params`. `detail` is for
developers, logs and API clients: plain English, never shown
as is. A 422 adds `errors`, one per invalid field, with pydantic's own codes.
"""

import logging
import traceback
from typing import Any

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import DBAPIError, IntegrityError
from starlette.exceptions import HTTPException as StarletteHTTPException

log = logging.getLogger(__name__)

# PostgreSQL's SQLSTATE for a duplicate key.
UNIQUE_VIOLATION = "23505"


class ApiError(HTTPException):
    """An error the frontend can explain: `code` names it, `params` fill it."""

    def __init__(
        self,
        status_code: int,
        code: str,
        detail: str,
        *,
        headers: dict[str, str] | None = None,
        **params: Any,
    ) -> None:
        super().__init__(status_code, detail, headers)
        self.code = code
        self.params = params


# For an HTTPException raised without a code (a library, a framework route).
STATUS_CODES = {
    400: "bad_request",
    401: "not_authenticated",
    403: "forbidden",
    404: "not_found",
    405: "method_not_allowed",
    409: "conflict",
    410: "gone",
    413: "payload_too_large",
    415: "unsupported_media_type",
    422: "invalid_input",
    429: "too_many_requests",
    503: "service_unavailable",
}


def error_body(
    request: Request,
    code: str,
    detail: str,
    params: dict[str, Any] | None = None,
    **extra: Any,
) -> dict[str, Any]:
    body: dict[str, Any] = {"code": code, "detail": detail}
    if params:
        body["params"] = params
    body.update(extra)
    body["request_id"] = request_id(request)
    return body


def request_id(request: Request) -> str:
    return getattr(request.state, "request_id", "")


def install(app: FastAPI) -> None:
    """Register the handlers that give every failure the shape above."""

    @app.exception_handler(StarletteHTTPException)
    async def http_error(request: Request, exc: StarletteHTTPException):
        code = getattr(exc, "code", None) or STATUS_CODES.get(
            exc.status_code, "http_error"
        )
        detail = exc.detail if isinstance(exc.detail, str) else str(exc.detail)
        return JSONResponse(
            error_body(request, code, detail, getattr(exc, "params", None)),
            status_code=exc.status_code,
            headers=exc.headers,
        )

    @app.exception_handler(RequestValidationError)
    async def validation_error(request: Request, exc: RequestValidationError):
        return JSONResponse(
            error_body(
                request,
                "invalid_input",
                "Invalid input.",
                errors=[field_error(e) for e in exc.errors()],
            ),
            status_code=422,
        )

    @app.exception_handler(IntegrityError)
    async def integrity_error(request: Request, exc: IntegrityError):
        """Two requests raced on the same row (a double click, two tabs): a
        unique constraint. Any other violation (not null, check, foreign key)
        is a bug: a 500, with where it happened. Logged by SQLSTATE and
        constraint only: PostgreSQL's message quotes the row's values (an
        email, a name)."""
        rid = request_id(request)
        sqlstate, constraint = integrity_details(exc)
        if sqlstate != UNIQUE_VIOLATION:
            log.error(
                "integrity error [%s]: sqlstate=%s constraint=%s\n%s",
                rid,
                sqlstate,
                constraint,
                "".join(traceback.format_tb(exc.__traceback__)),
            )
            return JSONResponse(
                error_body(request, "internal_error", "An unexpected error occurred."),
                status_code=500,
                headers={"X-Request-ID": rid},
            )
        log.warning(
            "unique violation [%s]: sqlstate=%s constraint=%s",
            rid,
            sqlstate,
            constraint,
        )
        return JSONResponse(
            error_body(request, "conflict", "This change conflicts with another one."),
            status_code=409,
        )

    @app.exception_handler(DBAPIError)
    async def database_error(request: Request, exc: DBAPIError):
        """The database is unreachable or restarting: the client may retry."""
        if not exc.connection_invalidated and not isinstance(
            exc.orig, OSError | ConnectionError
        ):
            raise exc  # a bug, not an outage: the 500 handler, with its trace
        log.error("database unavailable [%s]: %s", request_id(request), exc.orig)
        return JSONResponse(
            error_body(request, "service_unavailable", "The database is unavailable."),
            status_code=503,
            headers={"Retry-After": "10"},
        )

    @app.exception_handler(Exception)
    async def unexpected_error(request: Request, exc: Exception):
        """Never a bare "Internal Server Error": JSON, with a reference that
        support finds in the logs."""
        rid = request_id(request)
        log.error("unhandled error [%s]", rid, exc_info=exc)
        return JSONResponse(
            error_body(request, "internal_error", "An unexpected error occurred."),
            status_code=500,
            headers={"X-Request-ID": rid},
        )


def integrity_details(exc: IntegrityError) -> tuple[str | None, str | None]:
    """An integrity error's SQLSTATE and constraint name: what may be logged
    of it (never its message, which quotes the row)."""
    orig = exc.orig
    diag = getattr(orig, "diag", None)
    return getattr(orig, "sqlstate", None), getattr(diag, "constraint_name", None)


def field_error(error: Any) -> dict[str, Any]:
    """One invalid field: where, pydantic's code and its values (`min_length`),
    never the value sent (a password, personal data)."""
    loc = [str(part) for part in error.get("loc", ())]
    params = {
        key: value
        for key, value in (error.get("ctx") or {}).items()
        if isinstance(value, str | int | float | bool)
    }
    field = ".".join(p for p in loc if p not in {"body", "query", "path", "header"})
    return {
        "field": field,
        "code": error.get("type", "value_error"),
        "detail": error.get("msg", ""),
        **({"params": params} if params else {}),
    }
