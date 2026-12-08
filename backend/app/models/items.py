import uuid
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Index, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.db import Base, Entity
from app.models.categories import Category


class Item(Entity, Base):
    """The template's example resource: replace it with your own."""

    __tablename__ = "item"
    # The list's order and cursor (app.core.pagination).
    __table_args__ = (Index("ix_item_created_at_id", "created_at", "id"),)

    title: Mapped[str] = mapped_column(String(200))
    # When it was ticked; null while it is not done.
    done_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # Deleting a category leaves its items without one. Indexed: the
    # database looks items up by it on that delete, and so do filters.
    category_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("category.id", ondelete="SET NULL"), index=True
    )
    # Never loaded on access (an N+1 in a list): each query says how, with
    # `joinedload(Item.category)`, or the access raises.
    category: Mapped[Category | None] = relationship(lazy="raise")

    @property
    def done(self) -> bool:
        return self.done_at is not None
