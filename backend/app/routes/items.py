"""The template's example resource: a list of items to create, tick, file
under a category and delete. Replace it with your own domain."""

import uuid
from datetime import UTC, datetime

from fastapi import APIRouter
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.orm import joinedload

from app.core.db import Session
from app.core.errors import ApiError
from app.core.pagination import Cursor, Limit, Page, newest_first
from app.models import Category, Item

router = APIRouter(prefix="/api/items", tags=["items"])


class ItemCategory(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str


class ItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    done: bool
    done_at: datetime | None
    category: ItemCategory | None
    created_at: datetime
    updated_at: datetime


class ItemCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    category_id: uuid.UUID | None = None


class ItemUpdate(BaseModel):
    """Only the fields sent change; `category_id: null` removes the category."""

    title: str | None = Field(default=None, min_length=1, max_length=200)
    done: bool | None = None
    category_id: uuid.UUID | None = None


async def get_item(db: Session, item_id: uuid.UUID) -> Item:
    item = await db.get(Item, item_id, options=[joinedload(Item.category)])
    if item is None:
        raise ApiError(404, "item_not_found", "Item not found.")
    return item


async def find_category(db: Session, category_id: uuid.UUID | None) -> Category | None:
    if category_id is None:
        return None
    category = await db.get(Category, category_id)
    if category is None:
        raise ApiError(422, "category_not_found", "Category not found.")
    return category


@router.get("")
async def list_items(
    db: Session, limit: Limit = 50, cursor: Cursor = None
) -> Page[ItemOut]:
    # The category comes in the same query (a JOIN), not one query per item.
    query = select(Item).options(joinedload(Item.category))
    rows, next_cursor = await newest_first(db, query, Item, cursor=cursor, limit=limit)
    return Page(
        items=[ItemOut.model_validate(row) for row in rows], next_cursor=next_cursor
    )


@router.post("", status_code=201)
async def create_item(body: ItemCreate, db: Session) -> ItemOut:
    category = await find_category(db, body.category_id)
    item = Item(title=body.title.strip(), category=category)
    db.add(item)
    await db.commit()
    return ItemOut.model_validate(item)


@router.patch("/{item_id}")
async def update_item(item_id: uuid.UUID, body: ItemUpdate, db: Session) -> ItemOut:
    item = await get_item(db, item_id)
    if body.title is not None:
        item.title = body.title.strip()
    if body.done is not None and body.done != item.done:
        item.done_at = datetime.now(UTC) if body.done else None
    # Sent as null is not the same as not sent.
    if "category_id" in body.model_fields_set:
        item.category = await find_category(db, body.category_id)
    await db.commit()
    return ItemOut.model_validate(item)


@router.delete("/{item_id}", status_code=204)
async def delete_item(item_id: uuid.UUID, db: Session) -> None:
    item = await get_item(db, item_id)
    await db.delete(item)
    await db.commit()
