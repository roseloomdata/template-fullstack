# One image serving the API and the built frontend.

# Base images pinned by digest (Dependabot keeps them current).
FROM node:26.13-slim@sha256:e6bedef217677b276c591795e169840edd9096dbf13f29df8ef8d1856b8820bc AS frontend
WORKDIR /build/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
# Bundle only: the CI's frontend job has already type-checked this commit.
RUN npx vite build

FROM ghcr.io/astral-sh/uv:0.13.8-python3.13-bookworm-slim@sha256:9a9f205ad2f9aaf63597afef4042c455392f9253937028264b98226e91c09518 AS app
ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    PYTHONUNBUFFERED=1 \
    FRONTEND_DIST=/app/frontend \
    PORT=8080
# Security fixes published since the base image was built; and no pip, which
# uv replaces and whose vendored libraries would only add known flaws.
RUN apt-get update \
    && apt-get upgrade -y --no-install-recommends \
    && rm -rf /var/lib/apt/lists/* \
    && python -m pip uninstall --yes pip
WORKDIR /app/backend
COPY backend/pyproject.toml backend/uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project
COPY backend/ ./
RUN uv sync --frozen --no-dev
COPY --from=frontend /build/frontend/dist /app/frontend

# Never run as root.
RUN useradd --create-home --uid 10001 app
USER app

EXPOSE 8080
# Migrations first (idempotent), then the server. --no-proxy-headers: the
# app itself reads the client's address from X-Forwarded-For, trusting only
# the entries its proxies appended (TRUSTED_PROXY_HOPS, app.core.middleware);
# uvicorn's own handling would take the leftmost one, which the client writes.
CMD ["sh", "-c", "uv run --no-sync alembic upgrade head && exec uv run --no-sync uvicorn app.main:app --host 0.0.0.0 --port ${PORT} --no-proxy-headers"]
