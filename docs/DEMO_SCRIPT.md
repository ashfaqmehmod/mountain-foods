# Swap Point — 5-Minute Live Capstone Demo Script

**Project:** Swap Point (*"Exchange What You Have. Get What You Need."*)  
**Presenter:** Ashfaq Mehmood  
**Local URLs:** Frontend `http://localhost:5173` | Backend Docs `http://127.0.0.1:8000/docs`  
**Demo Accounts (seeded by `backend/seed.py`):**
- Customer / Trader 1: `user@store.com` (shop: `karachi-swap-corner`)
- Customer / Trader 2: `trader@swappoint.pk` (shop: `lahore-tech-pantry`)
- Admin / Moderator: `admin@store.com` (role: `admin`)

---

## Minute 0:00 – 0:45 | Business Problem & Storefront Browse (`/`)
1. Open **`http://localhost:5173`**.
2. Point out the hero workflow bar (`1. Upload Photo` -> `2. OpenAI Analysis` -> `3. Human Approval` -> `4. Peer Swap`), footer `API Connected` badge, and multi-criteria filter bar (keyword, category, city in Pakistan, condition, min/max PKR).
3. **Talking Point:** Explain how informal Pakistan WhatsApp/Facebook swap groups lack structured PKR valuation, city filtering, or dual handoff tracking — and how Swap Point solves this cleanly.

## Minute 0:45 – 2:00 | AI Product Analysis + Human Approval Gate (`/listings/new`)
1. Sign in as `trader@swappoint.pk` (or create a new account at `/signup`).
2. Navigate to **`List Item (AI)` (`/listings/new`)**.
3. Create a draft (e.g., `Keychron K2 Mechanical Keyboard`, PKR `14500`, looking for `Wireless headphones`), upload a JPEG/PNG/WebP photo (`<= 5 MB`), and submit **"Save Draft & Analyze with AI"**.
4. Show the **`AIReviewPanel`** output (confidence score, suggested category/title/description/PKR range, safety check flag, latency in ms).
5. Edit one field intentionally and click **"Approve & Publish Listing"** — emphasize that `user_approved_at` is required and AI **never** auto-publishes (`human_decision: "edited"` or `"approved"`).

## Minute 2:00 – 3:45 | AI Match Recommendations, Offer & Private Negotiation (`/listings/:id` -> `/exchanges/:id`)
1. On the published listing detail page, click **"Refresh AI Matches"** and show ranked swap suggestions (`match_score`, `value_gap_pkr`, rationale).
2. Click **"Propose Swap"** on a compatible listing from another shop (with optional PKR cash top-up) -> opens **`/exchanges/:id`**.
3. Send a private chat message in the Negotiation Room (`POST /exchanges/:id/messages`) and highlight the **Email Notification Audit Log** generated via Resend.
4. Click **"Confirm Final Terms"** as Proposer, switch session/incognito to `user@store.com` (Receiver), review and click **"Confirm Final Terms"** -> explain that **only dual human confirmation** transitions the swap to `terms_confirmed` and reserves both items.
5. Arrange off-platform delivery/cash handoff notice -> click **"Confirm Successful Completion"** on both accounts (`completed`, items marked `exchanged`), then submit a **1–5 Star Review**.

## Minute 3:45 – 4:30 | Moderation Console, AI Logs & Email Audit (`/admin`)
1. Sign in as `admin@store.com` -> open **`/admin`**.
2. Walk through **Listings Queue** (`flagged` safety items awaiting human approval), **AI Logs** (`model_name`, `status`, `safety_flag`, `human_decision`), **Email Logs** (`provider_message_id`, `status`), **Exchanges & Users** (disputes/suspension), and immutable **Audit Log**.

## Minute 4:30 – 5:00 | Automated Tests & 24-Case AI Evaluation (`pytest` + `evals/`)
1. Show terminal output of:
   - `uv run ruff check src tests alembic seed.py evals` & `uv run mypy src` (0 errors)
   - `uv run pytest -v` (legacy compatibility + Swap Point E2E + AI eval test)
   - `uv run python evals/run_ai_eval.py` & [LATEST_RESULTS.md](LATEST_RESULTS.md) (14 Vision + 10 Matching cases with measured schema, category, safety, and top-1 relevance scores).
