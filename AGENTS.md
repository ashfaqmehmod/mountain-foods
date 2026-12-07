# Project Configuration (`AGENTS.md`)

> **Plug-and-Play Notice:** This is the **only project-specific file** in the repository. Everything inside `.agent/` is universal and reads project context from here. When starting a new project, copy `.agent/` and update only the sections below.

---

## 1. Project Identity & Domain

- **Project Name:** **Zaiqa Mart** (`my-store`)
- **Context:** Edversity FDE Capstone — full-stack grocery & pantry e-commerce storefront and store operations platform.
- **User Roles:**
  - **Customer / Shopper:** Browses categories and products, views product details, manages `guest_cart`, signs up or logs in at checkout, places orders (`POST /orders`), and tracks personal orders (`/orders`).
  - **Store Operator / Admin:** Views the storefront in **Admin Preview Mode** (`POST /orders` returns `403` for admin accounts) and manages categories, inventory, stock levels, and order dispatch lifecycles inside `/admin`.

## 2. Tech Stack, Paths & Commands

- **Backend (`backend/src/my_store_api/`):** Python 3.14+, FastAPI, SQLModel, Pydantic Settings (`backend/.env`), Alembic (`backend/alembic/`), PostgreSQL 16 (Docker container `my-store-postgres` on port `5434`).
  - Run API: `Set-Location backend ; uv run fastapi dev`
  - Migrate: `Set-Location backend ; uv run alembic upgrade head`
  - Seed sample data: `Set-Location backend ; uv run python seed.py` (or optional SQL: `Get-Content backend\scripts\seed.sql -Raw | docker exec -i my-store-postgres psql -U postgres -d my_store`)
  - Verify backend: `Set-Location backend ; uv run ruff check src tests alembic seed.py ; uv run mypy src ; uv run pytest -v`
- **Frontend (`frontend/src/`):** React 19, Vite 6, Tailwind CSS v4, React Router 7 (`services/api.js`, `context/`, `components/`, `pages/`).
  - Run UI: `Set-Location frontend ; npm run dev` (`http://localhost:5173`)
  - Build UI: `Set-Location frontend ; npm run build`
- **API Testing (`bruno/`):** Bruno collection covering all endpoints (`Health`, `Static`, `Auth`, `Storefront`, `Admin`).

## 3. Core Domain Entities & Project Conventions

- **Tables (12 total):** `users`, `cities`, `customers`, `categories`, `suppliers`, `products`, `riders`, `discount_codes`, `orders`, `order_items`, `payments`, `reviews`.
- **Soft Deletes:** `users`, `categories`, `products`, `orders`, and `customers` use `deleted_at timestamptz NULL` and filter `deleted_at IS NULL` on active reads. Re-creating a soft-deleted category restores the existing row.
- **Role Guards:** `AdminUserDep` (`require_admin`) enforces `role == admin` (`403`) on `/admin/*`; `CustomerUserDep` (`require_customer`) enforces `role == customer` (`403`) on `POST /orders`; `POST /auth/signup` always assigns `role = customer`.
- **Media / Images:** Product and category images live in `backend/static/images/` served at `/static/...`. Store relative paths (e.g., `/static/images/categories/rice.jpg`) in PostgreSQL and resolve via `resolveImageUrl()` in `frontend/src/services/api.js` with `onError` `PLACEHOLDER_IMAGE` fallbacks.
- **Architecture:** Strict separation across `routers/` -> `services/` (`auth_service.py`, `catalog_service.py`, `order_service.py`) -> `crud.py` -> `models.py` & `schemas.py`.

## 4. Active Project Goals

- Maintain the **Zaiqa Mart** frosted-glass & deep-emerald storefront (`StorefrontPage`, `ProductDetailPage`, `CartPage`, `AuthPage`, `CheckoutPage`, `MyOrdersPage`) and two-column `/admin` console (`AdminDashboardPage`) wired to FastAPI.
- Expand optional domain features (`reviews`, `payments`, extended customer profile endpoints) cleanly using `.agent/skills/add-domain-entity/SKILL.md`.
- Maintain 100% passing `ruff`, `mypy`, `pytest`, Bruno assertions, and `vite build` checks via `.agent/skills/verify-project/SKILL.md`.

## 5. Universal `.agent/` System Index

- **Rules:** `.agent/rules/code-style-mentorship.md`, `.agent/rules/fullstack-architecture.md`
- **Skills:** `.agent/skills/add-domain-entity/SKILL.md`, `.agent/skills/verify-project/SKILL.md`, `.agent/skills/git-commit-helper/SKILL.md`
- **Agents:** `.agent/agents/` (`db-architect`, `backend-engineer`, `frontend-engineer`, `qa-verifier`, `code-reviewer`)
- **Hooks:** `.agent/hooks.json` & `.agent/hooks/` (`session-context.ps1`, `safety-guard.ps1`)
