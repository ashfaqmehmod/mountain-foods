# Swap Point — FDE Capstone Acceptance Checklist

**Project:** Swap Point (*"Exchange What You Have. Get What You Need."*)  
**Student Name:** Ashfaq Mehmood  
**Repository:** `https://github.com/ashfaqmehmod/mountain-foods.git`

---

## 8 Mandatory FDE Capstone Requirements

| # | Requirement | Status | Verification & Repository Evidence |
|---|---|---|---|
| **1** | **Real Business Problem** | **Ready** *(real field validation template ready)* | Documented in [PRD.md](PRD.md) Section 2 with research gaps separated cleanly; zero fabricated statistics. Field interview & survey instrument ready in [USER_RESEARCH_GUIDE.md](USER_RESEARCH_GUIDE.md). |
| **2** | **Complete End-to-End Business Workflow** | **Verified** | Input (shop/listing/photo) -> Processing -> AI suggestion/matching -> Human review/edit/approve -> Exchange offer/counteroffer -> Private chat -> Dual confirmations -> Reviews & Moderation ([listing_service.py](../backend/src/my_store_api/services/listing_service.py), [exchange_service.py](../backend/src/my_store_api/services/exchange_service.py)). |
| **3** | **Meaningful AI Component** | **Implemented & Tested** | Multimodal vision extraction + safety classification + semantic/PKR match ranking in [ai_service.py](../backend/src/my_store_api/services/ai_service.py) with strict Pydantic validation (`AIExtractionOutput`, `AIMatchBatchOutput`) and deterministic fallbacks. |
| **4** | **At Least Two Real External Integrations** | **Implemented & Unit-Tested** *(needs user API keys for live calls)* | **OpenAI API** (`openai` SDK in [ai_service.py](../backend/src/my_store_api/services/ai_service.py)) and **Resend** (`resend` SDK in [email_service.py](../backend/src/my_store_api/services/email_service.py)). Both tested with monkeypatched mocks in [test_swap_point.py](../backend/tests/test_swap_point.py); `backend/.env` keys remain to be populated by user. |
| **5** | **Database Persistence** | **Verified** | PostgreSQL 16 + Alembic migration [`d505bc4bc254`](../backend/alembic/versions/d505bc4bc254_add_swap_point_marketplace_tables.py) storing 22 tables (12 preserved + 10 Swap Point tables including `shops`, `product_images`, `ai_analyses`, `ai_match_recommendations`, `exchange_requests`, `exchange_status_events`, `messages`, `exchange_reviews`, `moderation_logs`, `email_notifications`). |
| **6** | **Human-in-the-Loop Gates** | **Verified** | AI cannot publish listings (`user_approved_at` gate + `safety_flag -> flagged` routing), cannot accept offers, and cannot lock/complete swaps without dual confirmation (`proposer_*` & `receiver_*` timestamps). Moderator console in `/admin` (`ModerationPanel.jsx`). |
| **7** | **Public Deployment Readiness, Auth, Logging & Security** | **Built Locally** *(deployment skipped per user)* | `scrypt` + HS256 JWT auth, role guards (`401`/`403` before `404`), upload MIME/magic-byte/`5 MB` caps, structured logging (`main.py`), `render.yaml`, `backend/Dockerfile`, `frontend/vercel.json`. Local FastAPI (`8000`) & Vite (`5173`) configured. |
| **8** | **Automated Tests & 20+ Case AI Evaluation** | **Verified** | `ruff check`: clean; `mypy src` (`34` files): clean; `pytest -v`: **`16/16` passed**; `vite build`: **`0` errors (`79` modules)**; AI Eval (`24` cases in [dataset.json](../backend/evals/dataset.json)): **`23/24` (`95.8%`)** in `deterministic_fallback` mode ([LATEST_RESULTS.md](../backend/evals/LATEST_RESULTS.md)). |

---

## Remaining User-Side Actions Before Live Grading
1. **Paste API Keys into `backend/.env` and Run Live AI Eval + Email Check:**
   - Add `OPENAI_API_KEY=...` and `RESEND_API_KEY=...` in `backend/.env`.
   - Run: `Set-Location backend ; uv run python evals/run_ai_eval.py --mode live`
2. **Collect Optional Real Interviews/Surveys:** Use [USER_RESEARCH_GUIDE.md](USER_RESEARCH_GUIDE.md) (`5–10` interviews or `15–30` survey responses) if required for your slide deck.
3. **Public Deploy (When Ready):** Deploy backend via `render.yaml` and `frontend/` to Vercel with `VITE_API_URL` set to your Render URL, then walk through [DEMO_SCRIPT.md](DEMO_SCRIPT.md).
