# Backend

FastAPI, async SQLAlchemy 2 with psycopg 3, Alembic, Python 3.13 managed by [uv](https://docs.astral.sh/uv/).

```
app/
  core/      config, database session, errors, middlewares, logs
  models/    SQLAlchemy tables, one module per domain, re-exported by app.models
  routes/    one router per domain, assembled in app/main.py
  main.py    the FastAPI app: lifespan, middlewares, routers, the built frontend
migrations/  Alembic
tests/       pytest, against a real PostgreSQL database (app_test)
```

```sh
uv sync
uv run alembic upgrade head
uv run uvicorn app.main:app --reload
uv run pytest
uv run alembic revision --autogenerate -m "add something"   # then read the generated file
```

The API speaks English: errors are raised as `ApiError(status, "code", "English detail.", **params)` and the frontend shows the code's sentence in the user's language (`frontend/src/lib/errorMessages.ts`).
