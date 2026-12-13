# Mountain Foods Backend (`backend/`)

FastAPI + SQLModel + Alembic + PostgreSQL 16 REST API following a strict layered architecture (`routers/` -> `services/` -> `crud.py` -> `models.py` & `schemas.py`).

## Folder Structure
```text
backend/
├── alembic/                 # Database migration environment and versioned revisions
├── scripts/seed.sql         # Optional SQL catalog & historical order seed data
├── src/my_store_api/
│   ├── config.py            # Pydantic Settings loaded from backend/.env
│   ├── database.py          # SQLAlchemy engine & session dependency
│   ├── dependencies.py      # Auth guards (CurrentUserDep, CustomerUserDep, AdminUserDep) & 404 loaders
│   ├── main.py              # FastAPI app factory, CORS middleware, static mount, router wiring
│   ├── models.py            # SQLModel database tables & enums (OrderStatus, UserRole)
│   ├── schemas.py           # Request/response Pydantic/SQLModel schemas
│   ├── crud.py              # Low-level SQLModel database queries
│   ├── routers/             # HTTP route handlers (health, auth, categories, suppliers, products, orders, admin)
│   └── services/            # Business logic (auth_service, catalog_service, order_service)
├── static/images/           # Category & product images served at /static/...
├── tests/                   # Pytest API & integration tests (test_health.py, test_store_api.py)
├── .env.example             # Environment variable template
├── alembic.ini              # Alembic configuration
├── pyproject.toml           # Python 3.14+ dependencies & FastAPI entrypoint
├── ruff.toml                # Ruff lint/formatting rules
└── seed.py                  # Idempotent local seed script (admin, customer, categories, products)
```

## Environment Variables (`backend/.env.example`)
Copy `.env.example` to `.env` before running migrations or tests:
- `DATABASE_URL` — PostgreSQL connection string (defaults to `postgresql+psycopg://postgres:postgres@localhost:5434/my_store`)
- `DEBUG` — Enable SQL/debug settings (`true` / `false`)
- `JWT_SECRET_KEY` — Signing secret for HS256 JWT tokens
- `JWT_EXPIRE_MINUTES` — Token lifetime in minutes (`1440` default)
- `CORS_ORIGINS` — JSON array of allowed frontend origins
- `SEED_ADMIN_PASSWORD` / `SEED_USER_PASSWORD` — Passwords read by `seed.py` and `pytest` (must be set in `backend/.env` when seeding or testing seeded accounts)

## Commands
```powershell
Set-Location backend
uv sync
uv run alembic current
uv run alembic upgrade head
uv run python seed.py
uv run fastapi dev
```

## Verification
```powershell
Set-Location backend
uv run ruff check src tests alembic seed.py
uv run mypy src
uv run pytest -v
```
