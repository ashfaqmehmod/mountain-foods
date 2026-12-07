---
name: add-domain-entity
description: >-
  Use this skill when adding a new database entity or API resource end-to-end
  across SQLModel, Alembic migrations, Pydantic schemas, CRUD helpers, services,
  FastAPI routers, Bruno API requests, and frontend UI.
---

# Add a New Domain Entity (End-to-End)

Follow these steps whenever adding a new core resource to a full-stack project.

## 1. Read Project Context (`AGENTS.md`)

1. Check root `AGENTS.md` for the backend package path, domain naming conventions, and whether schemas are co-located in `models.py` or split into `schemas.py`.

## 2. Define Model & Schemas (`models.py` & `schemas.py`)

1. Define the SQLModel ORM table `<Entity>` (`table=True`) with explicit column types and constraints.
2. Add a nullable soft-delete timestamp column on core business tables:
   ```python
   deleted_at: datetime | None = Field(
       default=None, sa_type=DateTime(timezone=True)
   )
   ```
3. Define Pydantic DTOs: `<Entity>Base`, `<Entity>Create`, `<Entity>Update`, and `<Entity>Read`.
4. Add concise `# WHY ...:` comments above non-obvious constraints (`unique=True`, `StringConstraints`, `JSONB`, foreign-key `ondelete`, `deleted_at`).

## 3. Generate & Apply Alembic Migration

1. Generate the migration from the backend directory:
   ```powershell
   uv run alembic revision --autogenerate -m "add <entity> table"
   ```
2. Inspect the generated migration in `alembic/versions/` to verify columns, foreign keys, and indexes.
3. Apply the migration and format/lint it:
   ```powershell
   uv run alembic upgrade head
   uv run ruff check --fix alembic
   uv run ruff format alembic
   ```

## 4. Implement Data Access (`crud.py`)

1. Write small (<35 lines), single-purpose functions: `list_<entities>`, `get_<entity>`, `create_<entity>`, `update_<entity>`, `delete_<entity>`.
2. Always filter active rows with `.where(col(<Entity>.deleted_at).is_(None))`.
3. Implement `delete_<entity>` as a **soft delete** (`entity.deleted_at = utc_now()`) instead of `session.delete(...)`.
4. If the table has a `UNIQUE` name or slug column, check for a soft-deleted match on create and restore it (`deleted_at = None`) when appropriate instead of raising `409 Conflict`.
5. Use `selectinload(...)` for relationships needed by response schemas to avoid N+1 queries.

## 5. Implement Business Logic (`services/<domain>.py`)

1. Put multi-step domain rules, calculations, or cross-entity orchestration in `services/` rather than stuffing routes or CRUD functions.
2. Keep functions under 35 lines and pass database errors cleanly without leaking internal stack traces.

## 6. Wire Dependencies & Router (`dependencies.py`, `routers/<resource>.py`, `main.py`)

1. Add a `get_<entity>_or_404` dependency in `dependencies.py` returning `404 Not Found` when missing or soft-deleted.
2. Create `routers/<resource>.py` with `APIRouter(prefix="/<resources>", tags=["<resources>"])` and register it in `main.py`.
3. Enforce clean REST status codes (`201 Created`, `200 OK`, `204 No Content`, `404 Not Found`, `409 Conflict`).

## 7. Add Bruno API Requests (`bruno/<Resource>/`)

1. Add `.bru` requests (UTF-8 **without BOM**) for List, Get, Create (saving the created ID with `bru.setVar`), Update, and Delete (Soft).
2. Add `assert` blocks verifying status codes and key JSON fields.

## 8. Wire Frontend UI (if applicable)

1. Route all HTTP calls through the centralized `src/services/api` helper.
2. Separate data fetching, state/hooks, and UI rendering into small components (`src/components/`, `src/pages/` or `app/`).
3. Add loading, empty, and error states plus `onError` placeholder fallbacks for images.

## 9. Verify & Recap

1. Run `.agent/skills/verify-project/SKILL.md`.
2. Conclude with the 3-bullet **"How to Explain This"** summary per `.agent/rules/code-style-mentorship.md`.
