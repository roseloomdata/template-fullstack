from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base, Entity


class Category(Entity, Base):
    """The example's second table: items point to it (see `Item.category`)."""

    __tablename__ = "category"

    name: Mapped[str] = mapped_column(String(50), unique=True)
