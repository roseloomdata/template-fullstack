"""Every table, imported here so that `Base.metadata` knows them all
(Alembic's autogenerate reads it)."""

from app.models.categories import Category
from app.models.items import Item

__all__ = ["Category", "Item"]
