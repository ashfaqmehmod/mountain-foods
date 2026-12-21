# Swap Point — Exchange What You Have. Get What You Need.


**Live Demo:** https://mountain-foods.vercel.app


An AI-powered peer-to-peer product exchange marketplace built for Pakistan (designed for international expansion) on top of React 19, Vite, Tailwind CSS, FastAPI, SQLModel, Alembic, and PostgreSQL, integrated with **OpenAI** (Vision product analysis & semantic swap matching) and **Resend** (transactional exchange email notifications).

Full approved 13-section FDE Capstone PRD: [docs/PRD.md](docs/PRD.md).

## Key Features & Architecture
1. **Real Business Problem:** Reduces informal, unsearchable Facebook/WhatsApp barter friction in Pakistan with structured PKR valuations, city filtering, personal shops, and dual confirmations.
2. **Complete End-to-End Workflow:** Shop setup -> Photo upload -> OpenAI Vision suggestion -> Human review/edit/approve publish -> AI swap recommendations -> Offer / Counteroffer / Private Chat -> Resend email notifications -> Dual terms & completion confirmation -> Post-swap reviews.
3. **Meaningful AI Component (`services/ai_service.py`):** OpenAI Vision (`gpt-4o-mini` configurable) structured JSON extraction validated by Pydantic + semantic/value-fairness compatibility matcher, each with deterministic fallback when offline or unconfigured.
4. **Two Real External Integrations:** **OpenAI API** (`openai` SDK) and **Resend** (`resend` SDK with `email_notifications` audit log).
5. **Relational PostgreSQL Database (`alembic`):** Preserves all 12 core store tables and adds `shops`, `product_images`, `ai_analyses`, `ai_match_recommendations`, `exchange_requests`, `exchange_status_events`, `messages`, `exchange_reviews`, `moderation_logs`, and `email_notifications`.
6. **Mandatory Human-in-the-Loop Gates:** AI never auto-publishes listings (`user_approved_at` gate), never auto-accepts swaps, requires dual confirmation to reserve (`terms_confirmed`) and complete (`completed`), and logs human moderator decisions (`ModerationLog`).
7. **Deployment Ready:** `backend/Dockerfile`, `backend/start.sh`, `render.yaml` (Render Web + Managed PostgreSQL), and `frontend/vercel.json` (Vercel SPA routing).
8. **Automated Tests & 24-Case AI Eval:** `pytest` backend suite (`test_health.py`, `test_store_api.py`, `test_swap_point.py`, `test_ai_eval_suite.py`) plus `backend/evals/run_ai_eval.py` (14 Vision + 10 Matching cases).

## Quick Start (Local Docker + Dev Servers)

### 1. Start PostgreSQL
```powershell
docker compose up -d
```

### 2. Configure, Migrate, Seed & Run Backend
```powershell
Set-Location backend
Copy-Item .env.example .env
# Add OPENAI_API_KEY and RESEND_API_KEY to backend/.env for live AI & email
uv sync
uv run alembic upgrade head
uv run python seed.py
uv run fastapi dev
```
API docs: `http://127.0.0.1:8000/docs`

### 3. Run Frontend
```powershell
Set-Location frontend
npm install
npm run dev
```
App URL: `http://localhost:5173`

## Verification & 24-Case AI Evaluation Suite
```powershell
Set-Location backend
uv run ruff check src tests alembic seed.py evals
uv run mypy src
uv run pytest -v
uv run python evals/run_ai_eval.py   # Uses OpenAI if OPENAI_API_KEY is set, else deterministic fallback
```

Frontend build:
```powershell
Set-Location frontend
npm run build
```

## Production Deployment (Render + Vercel)
1. **Backend on Render:** Connect repository using root `render.yaml` (`rootDir: backend`, Docker runtime, `/health` check). Configure `OPENAI_API_KEY`, `RESEND_API_KEY`, `EMAIL_FROM`, `CORS_ORIGINS`, and `APP_PUBLIC_URL` in Render Environment settings. `config.py` automatically normalizes Render's `postgres://` URLs to `postgresql+psycopg://`.
2. **Frontend on Vercel:** Import `frontend/` as the Root Directory (`vite build`, output `dist/`, `frontend/vercel.json` handles SPA rewrites) and set `VITE_API_URL` to your deployed Render backend URL.
