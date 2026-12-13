#!/usr/bin/env sh
set -eu

uv run alembic upgrade head
exec uv run uvicorn my_store_api.main:app --host 0.0.0.0 --port "${PORT:-8000}"
