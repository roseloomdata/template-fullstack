import os

# Must be set before the app (and its settings) are imported: the tests run
# on their own database, app_test (infra/dev/init-test-db.sql), migrated to
# head once per session and emptied after each test.
os.environ["DATABASE_URL"] = os.environ.get(
    "TEST_DATABASE_URL",
    "postgresql+psycopg://app:app@localhost:5432/app_test",
)

from collections.abc import Iterator
from pathlib import Path

import psycopg
import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient

from app.core.config import settings

BACKEND = Path(__file__).resolve().parent.parent

# Every table the tests write to, emptied after each test. Add yours.
TABLES = ["item", "category"]


def sql(query: str) -> None:
    conninfo = settings.database_url.replace("postgresql+psycopg://", "postgresql://")
    with psycopg.connect(conninfo, autocommit=True) as conn:
        conn.execute(query)  # type: ignore[arg-type]


@pytest.fixture(scope="session", autouse=True)
def migrated_database() -> None:
    command.upgrade(Config(str(BACKEND / "alembic.ini")), "head")


@pytest.fixture
def client() -> Iterator[TestClient]:
    from app.main import app

    with TestClient(app) as test_client:
        yield test_client
    sql(f"TRUNCATE {', '.join(TABLES)} CASCADE")
