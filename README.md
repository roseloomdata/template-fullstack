<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logotype-dark.svg">
    <img src="docs/assets/logotype.svg" alt="Rose Loom Data" height="64">
  </picture>
</p>

<h1 align="center">template-fullstack</h1>

<p align="center">
  A full-stack web app, ready to build on: FastAPI, PostgreSQL and React in one Docker image.
</p>

<p align="center">
  <a href="https://github.com/roseloomdata/template-fullstack/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/roseloomdata/template-fullstack/ci.yml?branch=main&style=flat-square&label=CI&labelColor=17191c"></a>
  <img alt="Python 3.13" src="https://img.shields.io/badge/Python-3.13-2d3238?style=flat-square&labelColor=17191c">
  <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-async%20SQLAlchemy-2d3238?style=flat-square&labelColor=17191c">
  <img alt="PostgreSQL 17" src="https://img.shields.io/badge/PostgreSQL-17-2d3238?style=flat-square&labelColor=17191c">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-2d3238?style=flat-square&labelColor=17191c">
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-5560e6?style=flat-square&labelColor=17191c"></a>
</p>

Rose Loom Data's starting point for a full-stack web app: a FastAPI backend on PostgreSQL and a React frontend, served together from one Docker image, with linting, tests and CI already in place. It assumes no hosting provider: the image runs wherever a container and a PostgreSQL database do.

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
4. Deployment: choose a host and add its deploy step yourself (see [Deployment](#deployment)).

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

## Continuous integration

Every push and pull request runs [the CI](.github/workflows/ci.yml): backend (lint with security and complexity rules, types, dependency audit, complexity gate, tests with coverage), frontend (dependency audit, lint, unit tests, build, duplication gate), a build of the production image and a Trivy scan of the repository. A [weekly job](.github/workflows/image-scan.yml) scans the production image. Dependabot proposes updates every week.

## Deployment

The template deploys nowhere by itself: the `Dockerfile` builds one image (backend and built frontend) that any host can run. On start, it applies the migrations, then serves on `PORT` (8080 by default). Set:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | `postgresql+psycopg://user:password@host:5432/name` |
| `PUBLIC_URL` | The app's public address, in `https://`: it turns the production guards on |
| `SECRET_KEY` | A long random value (`openssl rand -hex 32`); the app refuses to start without one in production |
| `TRUSTED_PROXY_HOPS` | How many proxies or load balancers sit in front of the app (usually `1`) |
| `PORT` | Optional, if the host chooses the port |
| `MIGRATE_ON_START` | Optional: `false` to skip the migrations on start (see below) |

By default every instance applies the migrations as it starts (one at a time, behind a PostgreSQL lock), so the image works with no setup. If the host has a release step that runs once before the new instances start (a pre-deploy command, a Kubernetes Job), run the migrations there with the same image, `alembic upgrade head`, and set `MIGRATE_ON_START=false`: a long migration then no longer delays the start, a failed one stops the deployment instead of every instance, and the app itself may run with a database role that cannot change the schema.

To deploy from the CI, add a job after the others in `ci.yml`, for pushes to `main`, with the host's secrets in a GitHub environment. Secrets never go in the repository.

## License

[MIT](LICENSE) © Rose Loom Data
