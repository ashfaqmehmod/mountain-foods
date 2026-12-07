---
name: verify-project
description: >-
  Use this skill to verify Docker and PostgreSQL health, Alembic migrations,
  backend lint/type-checks/tests, Bruno API endpoints, frontend build/lint,
  and edge cases before finishing a task or committing.
---

# Verify Project End-to-End

Run the checks below after modifying backend, database, API collection, or frontend files.

## 1. Docker & Database Health

From the project root and `backend/`:

```powershell
docker compose ps
Set-Location backend
uv run alembic current
```

- Confirm the PostgreSQL container is running and healthy.
- Confirm Alembic reports `(head)` with no pending unapplied migrations.
- Verify `GET /health` returns HTTP `200` with database connectivity confirmed.

## 2. Backend Lint, Types & Tests

From `backend/`:

```powershell
uv run ruff check src tests alembic
uv run mypy src
uv run pytest -v
```

Confirm zero lint errors, zero type errors, and 100% passing tests (including `404`, `409`, `422`, and soft-delete edge cases).

## 3. API & Bruno Collection Checks

- Verify `.bru` files in `bruno/` are UTF-8 without BOM and include `assert` blocks.
- Run endpoints against the running API (via `bru run` if Bruno CLI is installed, or via `pytest` / `TestClient` covering every route and edge case).

## 4. Frontend Build, Lint & Type-Check

From `frontend/` (when frontend files exist):

```powershell
Set-Location frontend
npm run build
```

- If `tsconfig.json` exists, also run `npx tsc --noEmit`.
- If `package.json` defines a `lint` script, also run `npm run lint`.
- Spot-check modified UI files:
  - No `dangerouslySetInnerHTML` on untrusted database/user strings.
  - Dynamic image elements provide `onError` placeholder fallbacks.
  - `204 No Content` responses are handled without calling `response.json()`.

## 5. Report Results

Report the exact commands run, pass/fail status, and any blockers or skipped checks before finishing.
