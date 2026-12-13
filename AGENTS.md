# Project Configuration (`AGENTS.md`)

> **Plug-and-Play Notice:** This is the **only project-specific file** in the repository. Everything inside `.agent/` is universal and reads project context from here. When starting a new project, copy `.agent/` and update only the sections below.

---

## 1. Project Identity & Domain

- **Project Name:** **Swap Point** (*"Exchange What You Have. Get What You Need."*) — evolved from `my-store` (`mountain-foods`)
- **Context:** Edversity FDE Capstone — AI-powered peer-to-peer product exchange marketplace for Pakistan (designed for international expansion) with full backward-compatibility for legacy storefront tables and routes.
- **User Roles:**
  - **Customer / Peer Trader (`customer`):** Manages a personal shop (`/my-shop`, `/shops/:slug`), uploads draft items with OpenAI Vision analysis, explicitly reviews/edits/approves listings before publishing (`/listings/new`), inspects AI swap matches, proposes offers/counteroffers with optional PKR cash top-up, negotiates in private chat (`/exchanges/:id`), confirms final terms & completion, and leaves 1–5 star reviews.
  - **Moderator (`moderator`) & Admin (`admin`):** Reviews flagged listings, AI logs, Resend email logs, disputes, and user suspensions in `/admin` (`ModerationPanel`), while admins also retain legacy store management capabilities.

## 2. Tech Stack, Paths & Commands

- **Backend (`backend/src/my_store_api/`):** Python 3.14+, FastAPI, SQLModel, Pydantic Settings (`backend/.env`), Alembic (`backend/alembic/`), PostgreSQL 16 (Docker container `my-store-postgres` on port `5434`), OpenAI SDK (`openai`), Resend SDK (`resend`).
  - Run API: `Set-Location backend ; uv run fastapi dev`
  - Migrate: `Set-Location backend ; uv run alembic upgrade head`
  - Seed sample data: `Set-Location backend ; uv run python seed.py`
  - Verify backend: `Set-Location backend ; uv run ruff check src tests alembic seed.py evals ; uv run mypy src ; uv run pytest -v`
  - Run 24-case AI Eval: `Set-Location backend ; uv run python evals/run_ai_eval.py`
- **Frontend (`frontend/src/`):** React 19, Vite 6, Tailwind CSS v4, React Router 7 (`services/api.js`, `context/`, `components/`, `pages/`).
  - Run UI: `Set-Location frontend ; npm run dev` (`http://localhost:5173`)
  - Build UI: `Set-Location frontend ; npm run build`
- **API Testing (`bruno/`):** Bruno collection covering `Health`, `Static`, `Auth`, `Storefront`, `Admin`, and `SwapPoint` endpoints.

## 3. Core Domain Entities & Project Conventions

- **Tables (22 total):** Preserves 12 legacy tables (`users`, `cities`, `customers`, `categories`, `suppliers`, `products`, `riders`, `discount_codes`, `orders`, `order_items`, `payments`, `reviews`) and adds 10 Swap Point tables (`shops`, `product_images`, `ai_analyses`, `ai_match_recommendations`, `exchange_requests`, `exchange_status_events`, `messages`, `exchange_reviews`, `moderation_logs`, `email_notifications`).
- **Soft Deletes:** `users`, `categories`, `products`, `orders`, `customers`, `shops`, and `exchange_requests` use `deleted_at timestamptz NULL` and filter `deleted_at IS NULL` on active reads. Re-creating a soft-deleted category restores the existing row.
- **Role & Human Approval Guards:** `AdminUserDep` (`require_admin`) enforces `role == admin` on legacy `/admin/*`; `ModeratorUserDep` (`require_moderator`) allows `admin` or `moderator` on `/admin/moderation/*`; `CustomerUserDep` enforces `customer` on `POST /orders`; `POST /auth/signup` always assigns `role = customer`. AI never auto-publishes (`user_approved_at` gate) or auto-confirms exchanges.
- **Media / Images:** Static & uploaded product images live in `backend/static/images/` and `backend/static/uploads/` served at `/static/...`. Store relative paths in PostgreSQL and resolve via `resolveImageUrl()` in `frontend/src/services/api.js` with `onError` `PLACEHOLDER_IMAGE` fallbacks.
- **Architecture:** Strict separation across `routers/` -> `services/` (`ai_service.py`, `auth_service.py`, `catalog_service.py`, `email_service.py`, `exchange_service.py`, `listing_service.py`, `moderation_service.py`, `order_service.py`, `shop_service.py`, `storage_service.py`) -> `crud.py` & `crud_swap.py` -> `models.py`, `schemas.py` & `schemas_swap.py`.

## 4. Active Project Goals

- Deliver the verified **Swap Point** FDE Capstone marketplace (`docs/PRD.md`) across Vercel (`frontend/vercel.json`) and Render (`render.yaml`, `backend/Dockerfile`).
- Maintain 100% passing `ruff`, `mypy`, `pytest`, 24-case AI evaluation (`backend/evals/`), Bruno assertions, and `vite build` checks via `.agent/skills/verify-project/SKILL.md`.

## 5. Universal `.agent/` System Index

- **Rules:** `.agent/rules/code-style-mentorship.md`, `.agent/rules/fullstack-architecture.md`
- **Skills:** `.agent/skills/add-domain-entity/SKILL.md`, `.agent/skills/verify-project/SKILL.md`, `.agent/skills/git-commit-helper/SKILL.md`
- **Agents:** `.agent/agents/` (`db-architect`, `backend-engineer`, `frontend-engineer`, `qa-verifier`, `code-reviewer`)
- **Hooks:** `.agent/hooks.json` & `.agent/hooks/` (`session-context.ps1`, `safety-guard.ps1`)
