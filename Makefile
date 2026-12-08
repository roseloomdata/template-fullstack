.PHONY: install up down migrate dev backend frontend test coverage lint format typecheck hooks

install:
	cd backend && uv sync
	cd frontend && npm install
	$(MAKE) hooks

# Git hooks: ruff, ty, oxlint, prettier and tsc before each commit, and
# Conventional Commits on its message.
hooks:
	uvx pre-commit install

# Local services: PostgreSQL (5432).
up:
	docker compose up -d --wait

down:
	docker compose down

migrate:
	cd backend && uv run alembic upgrade head

# Start services, apply migrations, then run both dev servers from the Procfile.
# Ctrl-C (or one server crashing) stops both servers; `make down` stops the services.
dev: up migrate
	uvx honcho start

backend:
	cd backend && uv run uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

frontend:
	cd frontend && npm run dev

test: up
	cd backend && uv run pytest -q

# Backend tests with line and branch coverage; HTML report in backend/htmlcov/.
coverage: up
	cd backend && uv run coverage run -m pytest -q && uv run coverage report && uv run coverage html

# Ruff (with bandit, complexity and size rules), then xenon's complexity gate.
lint:
	cd backend && uv run ruff check . && uv run ruff format --check .
	cd backend && uv run xenon app --max-absolute C --max-modules B --max-average A
	cd frontend && npm run lint && npm run format:check

format:
	cd backend && uv run ruff check --fix . && uv run ruff format .
	cd frontend && npm run lint:fix && npm run format

typecheck:
	cd backend && uv run ty check app
	cd frontend && npm run typecheck
