#!/bin/sh
# The production image's command (Dockerfile): migrations, then the server.
set -eu

# Idempotent, and one instance at a time (a PostgreSQL lock in
# migrations/env.py). MIGRATE_ON_START=false skips them, for a host that runs
# `alembic upgrade head` in a release step of its own; any other value
# migrates. A failed migration stops here: the server never runs on a schema
# it does not expect.
if [ "${MIGRATE_ON_START:-true}" != false ]; then
    alembic upgrade head
fi

# exec: uvicorn replaces the shell and receives the host's stop signal.
# --no-proxy-headers: the app itself reads the client's address from
# X-Forwarded-For, trusting only the entries its proxies appended
# (TRUSTED_PROXY_HOPS, app.core.middleware); uvicorn's own handling would
# take the leftmost one, which the client writes.
exec uvicorn app.main:app \
    --host 0.0.0.0 \
    --port "${PORT:-8080}" \
    --no-proxy-headers \
    --no-server-header
