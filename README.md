# template-fullstack

Rose Loom Data's starting point for a full-stack web app: a FastAPI backend on PostgreSQL and a React frontend, served together from one Docker image, with linting, tests, CI and deployment to Clever Cloud already in place.

It ships one example domain end to end: **items** (a paginated list to create, tick and delete), each filed under an optional **category** (a second table, to show a foreign key and how to load it). Table, migration, API, tests, typed client and pages. Replace it with your own domain.

## Getting started

Requirements: [uv](https://docs.astral.sh/uv/), Node.js 22.23 or newer (CI runs 26), and Docker (for PostgreSQL).

```bash
make install                            # backend and frontend dependencies, git hooks
cp backend/.env.example backend/.env    # optional: the defaults match `make up`
make dev                                # PostgreSQL, migrations, backend :8000, frontend :5173
```

- Application: <http://localhost:5173>
- API and its OpenAPI documentation: <http://localhost:8000/docs>

The test database, `app_test`, is created by `infra/dev/init-test-db.sql`, which PostgreSQL runs only when its volume is first created. If the tests fail because `app_test` does not exist (a volume older than the script), recreate the volume: `docker compose down -v`, then `make up` (this erases the local data).

## Starting a new project from this template

1. On GitHub, **Use this template** › **Create a new repository**.
2. Rename the app: `APP_NAME` in `backend/.env`, `appName` in `frontend/src/i18n/locales/*/common.ts`, the `<title>` in `frontend/index.html`, `frontend/public/favicon.svg`.
3. Replace the example: `backend/app/models/{items,categories}.py`, `backend/app/routes/{items,categories}.py`, its migration, `backend/tests/test_{items,categories}.py`, `frontend/src/api/{items,categories}.ts`, `frontend/src/pages/{Items,Categories}Page.tsx` and the `items` and `categories` locales. Keep `Entity` (`app/core/db.py`) and `app/core/pagination.py`: your models and lists build on them.
4. Deployment: create a Docker application and a PostgreSQL add-on on Clever Cloud, then set `CLEVER_TOKEN`, `CLEVER_SECRET` and `CLEVER_APP_ID` in the repository's « prod » environment (see below).

## Commands

| Command | Effect |
| --- | --- |
| `make dev` | Starts PostgreSQL, applies the migrations, runs both servers |
| `make down` | Stops PostgreSQL (data is kept) |
| `make migrate` | Applies the database migrations |
| `make test` | Backend tests, against the `app_test` database |
| `make coverage` | The same with line and branch coverage |
| `make lint` | Backend (ruff, xenon) and frontend (oxlint, prettier) lint |
| `make format` | Fixes and formats both |
| `make typecheck` | `ty` (backend) and `tsc` (frontend) |
| `cd frontend && npm test` | Frontend unit tests (Vitest) |
| `cd frontend && npm run build` | Type-checks and builds the frontend |
| `cd frontend && npm run gen:api` | Regenerates the TypeScript types from the backend's OpenAPI |
| `cd backend && uv run alembic revision --autogenerate -m "..."` | A new migration, to read before committing |

## Structure

```
backend/    FastAPI, async SQLAlchemy, Alembic (Python 3.13, uv)
frontend/   React 19, Vite, TypeScript, Tailwind v4, shadcn/ui (Base UI), TanStack Query, i18next
infra/      Local service init scripts
```

## Commits

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org): `type(scope)!: description`, with `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore` or `revert`. The `commit-msg` hook (`make hooks`) refuses any other message, and CI checks pull request titles, which become the commit on `main` when squash-merged.

## Continuous integration and deployment

Every push and pull request runs [the CI](.github/workflows/ci.yml): backend (lint with security and complexity rules, types, dependency audit, complexity gate, tests with coverage), frontend (dependency audit, lint, unit tests, build, duplication gate) and a Trivy scan of the repository. A [weekly job](.github/workflows/image-scan.yml) scans the production image. Dependabot proposes updates every week.

On a push to `main` that passes, the CI deploys the app to [Clever Cloud](https://www.clever.cloud), built from the `Dockerfile`, as long as the « prod » environment holds `CLEVER_TOKEN`, `CLEVER_SECRET` and `CLEVER_APP_ID` (otherwise the deploy step is skipped). On Clever Cloud, set `PUBLIC_URL` (https), `SECRET_KEY` (`openssl rand -hex 32`), `TRUSTED_PROXY_HOPS=1` and `DATABASE_URL` (`postgresql+psycopg://…`, from the PostgreSQL add-on). Secrets never go in the repository.
