"""Lists come in pages, newest first, read with a cursor (keyset pagination).

A page ends where the next one starts, even while rows are being added: the
cursor is the last row's `(created_at, id)`, never an offset. `id` breaks the
ties between rows created in the same transaction, so the order is total.
Each paginated table needs the matching index::

    __table_args__ = (Index("ix_item_created_at_id", "created_at", "id"),)
"""

import base64
import binascii
import uuid
from datetime import datetime
from typing import Annotated

from fastapi import Query
from pydantic import BaseModel
from sqlalchemy import Select, tuple_
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import Entity
from app.core.errors import ApiError

# Query parameters of a paginated list.
Limit = Annotated[int, Query(ge=1, le=100)]
Cursor = Annotated[str | None, Query(max_length=200)]


class Page[T](BaseModel):
    items: list[T]
    # To pass as `cursor` for the next page; null on the last one.
    next_cursor: str | None


def encode_cursor(row: Entity) -> str:
    raw = f"{row.created_at.isoformat()}|{row.id}"
    return base64.urlsafe_b64encode(raw.encode()).decode().rstrip("=")


def decode_cursor(cursor: str) -> tuple[datetime, uuid.UUID]:
    try:
        raw = base64.urlsafe_b64decode(cursor + "=" * (-len(cursor) % 4)).decode()
        created_at, row_id = raw.split("|")
        return datetime.fromisoformat(created_at), uuid.UUID(row_id)
    except (ValueError, binascii.Error) as exc:
        raise ApiError(422, "invalid_cursor", "Invalid cursor.") from exc


async def newest_first[E: Entity](
    db: AsyncSession,
    query: Select[E],
    model: type[E],
    *,
    cursor: str | None,
    limit: int,
) -> tuple[list[E], str | None]:
    """One page of `query`'s rows, newest first, and the next page's cursor."""
    query = query.order_by(model.created_at.desc(), model.id.desc())
    if cursor:
        query = query.where(
            tuple_(model.created_at, model.id) < tuple_(*decode_cursor(cursor))
        )
    # One row more than asked says whether there is a next page.
    rows = list(await db.scalars(query.limit(limit + 1)))
    if len(rows) <= limit:
        return rows, None
    return rows[:limit], encode_cursor(rows[limit - 1])
