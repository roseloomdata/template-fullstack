"""The example's second resource: categories that items point to."""

import uuid
from datetime import datetime

from fastapi import APIRouter
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select

from app.core.db import Session
from app.core.errors import ApiError
from app.models import Category

router = APIRouter(prefix="/api/categories", tags=["categories"])

# A short reference list, shown whole in a picker: capped, not paginated.
# A list that grows with use is paginated (see app/routes/items.py).
MAX_CATEGORIES = 100


class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    created_at: datetime
    updated_at: datetime


class CategoryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=50)


@router.get("")
async def list_categories(db: Session) -> list[CategoryOut]:
    rows = await db.scalars(
        select(Category).order_by(Category.name, Category.id).limit(MAX_CATEGORIES)
    )
    return [CategoryOut.model_validate(row) for row in rows]


@router.post("", status_code=201)
async def create_category(body: CategoryCreate, db: Session) -> CategoryOut:
    name = body.name.strip()
    # Checked first for a clear message; two requests racing still meet the
    # unique constraint (a 409 `conflict`).
    if await db.scalar(select(Category.id).where(Category.name == name)):
        raise ApiError(
            409, "category_exists", "A category with this name exists.", name=name
        )
    category = Category(name=name)
    db.add(category)
    await db.commit()
    return CategoryOut.model_validate(category)


@router.delete("/{category_id}", status_code=204)
async def delete_category(category_id: uuid.UUID, db: Session) -> None:
    category = await db.get(Category, category_id)
    if category is None:
        raise ApiError(404, "category_not_found", "Category not found.")
    # Its items lose their category in the database (ON DELETE SET NULL).
    await db.delete(category)
    await db.commit()
