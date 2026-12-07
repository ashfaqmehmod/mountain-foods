# Full-Stack Architecture Rules

These rules define the universal architecture and engineering standards for full-stack applications built with **Python + FastAPI + SQLModel + Alembic + PostgreSQL + Docker** on the backend, **Next.js / React + TypeScript / JavaScript + Tailwind CSS** on the frontend, and **Bruno** for API testing.

## 1. Backend Standards (FastAPI + SQLModel + Alembic + PostgreSQL + Docker)

- **Strict Separation of Concerns**:
  - `routers/<resource>.py` — HTTP routing, query/path parameter parsing, dependency injection, and HTTP status codes only. No raw SQL or multi-step business logic inside route handlers.
  - `services/<domain>.py` — Business logic, domain validation, multi-entity orchestration, calculations, and transaction boundaries.
  - `crud.py` — Focused database queries and persistence helpers (`list_*`, `get_*`, `create_*`, `update_*`, `delete_*`).
  - `models.py` — SQLModel ORM table definitions (`table=True`) and database constraints.
  - `schemas.py` — Pydantic request/response DTOs (`<Entity>Create`, `<Entity>Update`, `<Entity>Read`); small services may temporarily co-locate schemas in `models.py` until split.
  - `dependencies.py` — Reusable FastAPI `Depends` helpers (`SessionDep`, `get_<entity>_or_404`).
- **Environment-Based Configuration**: Manage all environment settings (`DATABASE_URL`, `DEBUG`, `CORS_ORIGINS`, API keys) via `pydantic-settings` (`BaseSettings` + `@lru_cache` `get_settings()`). Never hardcode secrets, credentials, or environment-specific URLs.
- **Soft Deletes by Default**: Never hard-delete core business records that participate in historical transactions or audit trails. Use a nullable `deleted_at: datetime | None` (`DateTime(timezone=True)`) column and filter `WHERE deleted_at IS NULL` on all standard reads.
- **Schema Changes via Alembic**: Manage PostgreSQL schema changes exclusively through Alembic migrations (`alembic revision --autogenerate` + `alembic upgrade head`) alongside Dockerized PostgreSQL — never alter database tables manually out of band.
- **Static & Media Assets**: Serve uploaded or static media from a backend `StaticFiles` mount (or object storage) and persist **relative paths** (e.g., `/static/images/...`) in PostgreSQL — never hardcode `http://localhost:...` in database rows.
- **REST Status Codes & Error Handling**:
  - Return `200 OK` on `GET`/`PATCH`, `201 Created` on `POST`, `204 No Content` on `DELETE`.
  - Return consistent JSON error shapes (`{"detail": "..."}`): `400`/`422` for validation failures, `401`/`403` for auth failures, `404 Not Found` for missing or soft-deleted records, `409 Conflict` for duplicate unique fields or integrity errors (via a global `IntegrityError` handler), and `503 Service Unavailable` when DB health checks fail.
- **Static Quality Gates**: Backend Python code must pass `ruff check` and `mypy` with zero errors.

## 2. Frontend Standards (Next.js / React + TypeScript / JavaScript + Tailwind CSS)

- **Clean Folder Layout (`src/`)**: Keep `services/api` (HTTP client, URL resolution, formatters, error extraction), `components/` (reusable UI), `pages/` or Next.js `app/` (route views), `hooks/` (custom hooks), and `types/` (TypeScript interfaces, when using TS) cleanly separated.
- **Centralized API Client**: Keep all `fetch` calls and base URL configuration (`VITE_API_BASE_URL` or `NEXT_PUBLIC_API_BASE_URL`) inside `services/api`. Handle `204 No Content` responses without calling `response.json()`, and parse FastAPI `detail` error payloads into readable messages.
- **Safe JSX Rendering**: Rely on React's automatic JSX escaping — never use `dangerouslySetInnerHTML` with untrusted database or user strings.
- **Graceful UX & Performance**:
  - Provide `onError` fallback placeholders on dynamic images, plus clear loading, empty, and error states.
  - Debounce search/filter inputs, use `Map`/`Set` for `O(1)` lookups, use `Promise.all()` for independent concurrent fetches, and guard async `useEffect` calls against unmounted updates.
- **Build Quality**: Frontend code must pass `npm run build` (plus `npx tsc --noEmit` / `npm run lint` when configured) with zero errors.

## 3. API Testing Standards (Bruno)

- Store collections in `bruno/` with `.bru` files saved as **UTF-8 without BOM** (BOM bytes break Bruno's parser).
- Include `assert` blocks checking HTTP status codes and key response fields, plus `script:post-response` variable chaining (`bru.setVar(...)`) for Create → Update → Delete lifecycles.

## 4. Git & Security Hygiene

- Never commit `.env`, `.env.*` (except `.env.example`), secrets, private data, `.venv/`, `node_modules/`, or caches (`__pycache__/`, `.mypy_cache/`, `.ruff_cache/`, `.pytest_cache/`, `dist/`, `.next/`).
- Write atomic Conventional Commits (`feat:`, `fix:`, `refactor:`, `chore:`, `docs:`, `test:`).
