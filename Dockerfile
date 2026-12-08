# One image serving the API and the built frontend.

# Base images pinned by digest (Dependabot keeps them current).
FROM node:26.13-slim@sha256:e6bedef217677b276c591795e169840edd9096dbf13f29df8ef8d1856b8820bc AS frontend
WORKDIR /build/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
# Bundle only: the CI's frontend job has already type-checked this commit.
RUN npx vite build

# The project is not a package (no build-system): only its dependencies go in.
FROM ghcr.io/astral-sh/uv:0.13.8-python3.13-bookworm-slim@sha256:9a9f205ad2f9aaf63597afef4042c455392f9253937028264b98226e91c09518 AS backend
ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy
WORKDIR /app/backend
COPY backend/pyproject.toml backend/uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project

# Same Python as the uv image above, at the same path: the venv runs as is.
FROM python:3.13-slim-bookworm@sha256:f0fa218d5b06f9b9235024fa061cde2cb141f726de52134471053d2d9b5324a3 AS app
ENV PATH=/app/backend/.venv/bin:$PATH \
    PYTHONUNBUFFERED=1 \
    FRONTEND_DIST=/app/frontend \
    PORT=8080
# Security fixes published since the base image was built; no pip, whose
# vendored libraries would only add known flaws; never run as root.
RUN apt-get update \
    && apt-get upgrade -y --no-install-recommends \
    && rm -rf /var/lib/apt/lists/* \
    && python -m pip uninstall --yes pip \
    && useradd --uid 10001 app
WORKDIR /app/backend
COPY --from=backend /app/backend/.venv ./.venv
COPY backend/ ./
COPY --from=frontend /build/frontend/dist /app/frontend
USER app

EXPOSE 8080
# Migrations first (idempotent), then the server. --no-proxy-headers: the
# app itself reads the client's address from X-Forwarded-For, trusting only
# the entries its proxies appended (TRUSTED_PROXY_HOPS, app.core.middleware);
# uvicorn's own handling would take the leftmost one, which the client writes.
CMD ["sh", "-c", "alembic upgrade head && exec uvicorn app.main:app --host 0.0.0.0 --port \"$PORT\" --no-proxy-headers --no-server-header"]
