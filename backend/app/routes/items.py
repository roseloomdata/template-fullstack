"""The template's example resource: a list of items to create, tick and
delete. Replace it with your own domain."""

import uuid
from datetime import datetime

from fastapi import APIRouter
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select

from app.core.db import Session
from app.core.errors import ApiError
from app.models import Item

router = APIRouter(prefix="/api/items", tags=["items"])


class ItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    done: bool
    created_at: datetime


class ItemCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)


class ItemUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    done: bool | None = None


async def get_item(db: Session, item_id: uuid.UUID) -> Item:
    item = await db.get(Item, item_id)
    if item is None:
        raise ApiError(404, "item_not_found", "Item not found.")
    return item


@router.get("")
async def list_items(db: Session) -> list[ItemOut]:
    rows = await db.scalars(select(Item).order_by(Item.created_at.desc()).limit(500))
    return [ItemOut.model_validate(row) for row in rows]


@router.post("", status_code=201)
async def create_item(body: ItemCreate, db: Session) -> ItemOut:
    item = Item(title=body.title.strip())
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return ItemOut.model_validate(item)


@router.patch("/{item_id}")
async def update_item(item_id: uuid.UUID, body: ItemUpdate, db: Session) -> ItemOut:
    item = await get_item(db, item_id)
    if body.title is not None:
        item.title = body.title.strip()
    if body.done is not None:
        item.done = body.done
    await db.commit()
    return ItemOut.model_validate(item)


@router.delete("/{item_id}", status_code=204)
async def delete_item(item_id: uuid.UUID, db: Session) -> None:
    item = await get_item(db, item_id)
    await db.delete(item)
    await db.commit()
