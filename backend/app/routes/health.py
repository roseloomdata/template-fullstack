from fastapi import APIRouter
from sqlalchemy import text

from app.core.db import Session

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health")
async def health(db: Session) -> dict[str, str]:
    """Liveness and database check, for the platform's health probe."""
    await db.execute(text("SELECT 1"))
    return {"status": "ok"}
