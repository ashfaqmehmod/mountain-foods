# SWAP POINT — PRODUCT REQUIREMENTS DOCUMENT (PRD)

**Tagline:** *Exchange What You Have. Get What You Need.*
**Status:** Approved (`v1.0`) — December 13, 2026

---

## Capstone Compliance Matrix (All 8 Mandatory Requirements)

| # | Mandatory FDE Capstone Requirement | How Swap Point Satisfies It | Primary Verification Evidence |
| :--- | :--- | :--- | :--- |
| **1** | **Real Business Problem** | Addresses cash-only bias, slow unstructured listing creation, and manual trade-hunting for unused goods among Pakistani households, students, and micro-shop owners. Separates observable facts from unvalidated assumptions and defines an interview/survey validation plan (zero fabricated stats). | PRD Section 2 + User Research Plan |
| **2** | **One Complete Business Workflow** | Complete 17-step end-to-end workflow: Register/Shop -> Upload Photo -> Store Draft -> OpenAI Vision Analysis -> Validation -> Human Review/Approve -> Publish -> AI Match Recommendations -> Propose Offer (+ optional PKR cash) -> Accept/Reject/Counteroffer -> Private Messaging -> Dual Term Confirmation -> Self-Arranged Handoff -> Dual Completion -> Mutual Review. | Live public workflow + `pytest` E2E integration tests |
| **3** | **Real AI Component** | Two substantive AI capabilities via **OpenAI API**: (a) Multimodal product image recognition & structured metadata extraction (category, title, description, condition cues, PKR value band, tags, safety flag), and (b) Semantic + value-aware exchange compatibility matching with plain-English rationale. | `ai_service.py` + `ai_analyses` / `ai_match_recommendations` tables + AI Eval Report |
| **4** | **At Least Two External Integrations** | (1) **OpenAI API** (Vision + Structured Outputs + Matching) and (2) **Resend API** (real transactional emails on new offers, counteroffers, dual term lock, and completion, persisted in `email_notifications`). | Live API calls, DB audit logs, unit + integration tests |
| **5** | **Database** | PostgreSQL 16 (SQLModel + Alembic migrations) persisting users, shops, products, product images, AI analyses, AI match recommendations, exchange requests, status events, private messages, reviews, moderation logs, and email notification logs with soft deletes. | Alembic migrations (`head`) + live PostgreSQL schema |
| **6** | **Human Review** | Mandatory human approval gates enforced in both UI and backend/DB: owners must explicitly approve/edit AI suggestions before publishing; both users must confirm offers, final terms, and completion; only human admins/moderators can remove listings or suspend accounts. AI never takes autonomous consequential actions. | DB timestamp invariants (`user_approved_at`, dual confirmation columns) + RBAC tests |
| **7** | **Public Deployment** | Public **Vercel** frontend (React 19 + Vite + Tailwind v4), public **Render** backend (FastAPI + Docker), managed **PostgreSQL**, HTTPS, JWT auth, structured logging, global error handlers, `GET /health`, and env-only secrets. | Public URLs + live smoke test checklist |
| **8** | **Testing and AI Evaluation** | Automated `pytest` suite (`ruff` + `mypy` + `vite build` + Bruno `.bru` checks) plus a **runnable 24-case AI Evaluation Suite** (`backend/evals/run_ai_eval.py`) executed against real OpenAI responses with measured accuracy, schema validity, and latency metrics. | `pytest -v` output + committed `eval_results.json` & report |

---

## 1. Project Details

| Field | Detail |
| :--- | :--- |
| **Student Name** | **Ashfaq Mehmood** |
| **Project Name** | **Swap Point** |
| **Tagline** | Exchange What You Have. Get What You Need. |
| **One-Sentence Summary** | Swap Point is an AI-powered peer-to-peer product exchange marketplace starting in Pakistan (built for international expansion) that helps everyday owners of unused goods and small independent shop owners turn idle items into needed products—with optional cash top-ups—using AI photo recognition, structured listing suggestions, and compatibility matching under mandatory human approval. |
| **Date & Version** | December 13, 2026 — **v1.0 (Approved)** |
| **Base Repository** | `https://github.com/ashfaqmehmod/mountain-foods.git` (evolving existing React 19 + Vite 6 + Tailwind CSS v4 + FastAPI + SQLModel + Alembic + PostgreSQL 16 architecture) |

- **Problem Statement:** Everyday consumers, students, and small shop owners in Pakistan hold usable, idle products but cannot efficiently trade them for items they need because existing classifieds platforms are cash-only, require tedious manual listing entry, lack two-way barter compatibility matching, and provide no structured negotiation, cash-difference tracking, or verified exchange history.
- **Intended Business Outcome:** Reduce listing creation effort via AI photo-to-listing suggestions (target: **< 2 minutes** from photo upload to human-approved publication), automatically surface relevant peer-to-peer swap candidates, and deliver an auditable, dual-confirmed exchange workflow with **zero autonomous AI approvals** on publishing, exchange agreements, or moderation.

---

## 2. Problem

### Who Experiences the Problem?
1. **Everyday Households, University Students & Young Professionals in Pakistan (Product Owners & Seekers):** Individuals who own working items they no longer use (smartphones, laptops/accessories, textbooks, small appliances, sports/fitness gear, apparel, homeware) and want different useful items without paying full retail cash prices.
2. **Small Local & Home-Based Shop Owners (Micro-Merchants):** Independent sellers holding slow-moving stock who want to trade stagnant inventory for higher-demand goods or business essentials.

### What Happens Today & How People Currently Exchange Products
- Users post ads on general cash-first classifieds (such as OLX Pakistan), Facebook Marketplace, or informal WhatsApp/Facebook barter groups.
- **Manual listing friction:** Owners manually guess categories, type vague titles/descriptions, and omit condition or fair-value context—causing poor search visibility and repetitive buyer questions.
- **Cash-only bias & manual trade hunting:** Existing classifieds do not match reciprocal wants ("I have X, I want Y"). Users append "open to exchange" in free text and scroll through hundreds of unrelated cash ads hoping to spot a match.
- **Unstructured negotiation & broken trust:** Discussions spill across Facebook comments and WhatsApp chats without formal offer records, agreed cash-difference tracking, reservation status, or verified swap reviews—leading to ghosting, cash-top-up disputes, and double-promised items.

### Frequency & Cost (Time, Money, Mistakes)
- **Frequency *(Assumption to validate)*:** Households accumulate idle items multiple times per year (semester transitions, tech upgrades, seasonal wardrobe changes, relocations); small shop owners encounter slow-moving stock monthly.
- **Time Cost:** Minutes to hours spent drafting listings, answering repeated spec/condition questions, and manually browsing unrelated listings to find a reciprocal swap.
- **Financial Cost:** Accepting steep cash liquidation discounts just to sell an item, then paying full retail price for the replacement—or letting usable items lose value sitting in storage.
- **Mistakes & Friction:** Misaligned value expectations, ambiguous verbal cash-top-up terms, no reservation lock once agreed, and lack of post-swap accountability.

### Evidence, Assumptions & Research Gaps (Zero Fabricated Evidence)
- **Directly Observable Today:** Major classified platforms in Pakistan (OLX, Facebook Marketplace) are publicly verifiable as cash-first listing boards without AI photo-to-listing extraction, automated two-way barter compatibility matching, or dual-confirmed exchange state tracking.
- **Unvalidated Assumptions & Research Gaps:**
  1. Actual median time users spend creating listings and finding trade partners today.
  2. Top 5 product categories in Pakistan with the highest real willingness to swap.
  3. Preferred handoff style (in-city meetup vs. self-arranged courier) and maximum comfortable cash top-up ratio.
  4. Main trust barriers preventing first-time users from completing a peer-to-peer swap.
- **Recommended Primary User Research (No Invented Data):**
  - Conduct **8–12 structured 15-minute interviews** with students, professionals (Karachi, Lahore, Islamabad), and 2–3 small shop owners who currently post on OLX/Facebook Marketplace.
  - Run an **8-question survey** (target: 30–50 real respondents) capturing swap frequency, top frustration, desired categories, and trust requirements. Document real findings in a post-research appendix once collected.

---

## 3. Users

> *Identity Model:* Every registered marketplace member (`role = customer` / `user`) can act as a **Product Owner**, **Product Seeker**, and **Shop Owner** through their personal Swap Point shop. Governance is restricted to **Administrators / Moderators** (`role = admin` or `moderator`).

| User Role | Primary Needs & Tasks | Explicit Approval Authority (Human-in-the-Loop) |
| :--- | :--- | :--- |
| **1. Product Owner** | Upload product photos & optional notes, trigger AI recognition, review/edit suggested title/category/description/condition/value, publish listing, view incoming offers, negotiate via private messages, accept/reject/counteroffer, confirm final terms & completion, rate counterparty. | **Solely approves or edits** AI listing suggestions before publication; **solely approves** incoming exchange offers, counteroffers, final terms, and exchange completion. |
| **2. Product Seeker** | Search and filter active listings (keyword, category, city, condition, PKR value range), inspect AI-recommended compatible swaps, submit exchange offers (item + optional PKR cash top-up), negotiate privately, confirm final terms & completion, leave review. | **Solely approves** whether to act on or dismiss AI match recommendations, sets offer/cash-top-up terms, and confirms final terms & completion. |
| **3. Shop Owner** | Create and manage a personal Swap Point Shop (`/shops/:slug`) with shop name, city, bio, contact preferences, catalog of active/exchanged items, and public swap rating history. | **Approves** shop profile settings, all listings published in their shop, and every swap agreement involving their shop's items. |
| **4. Administrator / Moderator** | Access `/admin` Console to review flagged/reported listings and exchanges, inspect AI analysis logs & confidence scores, manage platform categories, suspend/reinstate abusive accounts, and monitor platform health. | **Solely approves** moderation actions (listing removal/restoration, category changes, user suspension). AI may flag suspicious content, but **cannot** delete listings or suspend accounts. |

---

## 4. Workflow

1. **Register & Create Shop:** User signs up and creates a personal shop (`/shops/:slug`).
2. **Upload Images & Info:** User uploads 1–4 product photos (`JPEG/PNG/WebP`, `<= 5 MB`) and optional notes/condition/desired swap.
3. **Store Submitted Info:** Draft persisted (`listing_status = pending_ai`) before calling external AI.
4. **AI Analyzes Image & Notes:** OpenAI Vision inspects image + notes + valid DB categories.
5. **AI Suggests Metadata & Matches:** AI returns structured title, category, description, condition cues, PKR value range, tags, safety flag, and candidate match rationale.
6. **System Validates AI Output:** Strict Pydantic schema validation with 1 repair retry or manual fallback.
7. **User Reviews & Approves/Edits:** Mandatory Human Gate #1—owner reviews, edits, and clicks Approve & Publish.
8. **Product Becomes Live:** Listing enters `active` (or `flagged` if safety flag triggers for moderator review).
9. **AI Identifies Compatible Products:** Hybrid OpenAI + deterministic matcher ranks top 5 compatible active listings from other users.
10. **User Reviews Recommended Exchange:** Mandatory Human Gate #2—user compares items and decides to dismiss or propose swap.
11. **Create Exchange Offer (+ Optional Cash):** Proposer submits offer with optional PKR cash top-up; Resend notifies recipient by email.
12. **Other User Accepts, Rejects, or Counteroffers:** Recipient decides; Resend notifies proposer.
13. **Private Messaging Negotiation:** Both participants negotiate privately inside the exchange thread.
14. **Both Confirm Final Terms:** Dual Human Gate—once both confirm, status becomes `terms_confirmed` and both products become `reserved`; Resend emails both.
15. **Self-Arranged Delivery & Payment:** Users independently handle delivery and any agreed cash top-up off-platform.
16. **Both Confirm Successful Completion:** Dual Human Gate—once both confirm, status becomes `completed` and both products become `exchanged`; Resend emails both.
17. **Record Exchange & Enable Reviews:** Both participants can submit 1–5 star ratings and reviews displayed on shop profiles.

---

## 5. Scope

### Must Have (Capstone MVP)
- User registration & login (`scrypt` + HS256 JWT + `GET /auth/me` validation).
- User profiles & individual user shops (`/shops/:slug`).
- Product management (user-owned listings, condition, PKR value, desired exchange, lifecycle status, soft deletes).
- Multipart product image upload (`JPEG`/`PNG`/`WebP`, `<= 5 MB`).
- Marketplace search & filtering (keyword, category, city, condition, value range, pagination).
- OpenAI Vision product recognition & structured suggestions + Pydantic validation + manual fallback.
- AI exchange compatibility matching + deterministic fallback.
- Mandatory human-in-the-loop approval gates (publish, offer/counteroffer, dual terms, dual completion, human moderation).
- Exchange workflow with optional cash top-up, private messaging, Resend email notifications, post-exchange reviews, and `/admin` moderation console.
- Public deployment (Vercel + Render + PostgreSQL), structured logging, health checks, automated `pytest` tests, and `>= 20` runnable AI evaluation test cases.

### Should Have
- Multi-image gallery upload, watchlist bookmarks, dispute/report flagging into `/admin`, currency-ready metadata (`PKR` default).

### Won't Have
- In-app payment gateway/escrow, automated courier booking, autonomous AI actions, or native mobile apps.

---

## 6. Requirements

- Functional: Ownership & RBAC guards (`401`/`403` before `404`), multipart upload safety, strict exchange state machine, participant-only messaging, dual confirmation invariants, human moderation audit logs.
- Non-Functional: `< 300 ms` CRUD API p95, `15 s` AI timeout with fallback, zero `ruff`/`mypy`/`vite build` errors, soft deletes on core entities, responsive UI with `onError` image fallbacks.

---

## 7. AI Component

1. **Multimodal Vision Product Understanding (`analyze_product_image`):** Uses OpenAI Vision (`gpt-4o-mini` configurable) with strict JSON schema output validated by Pydantic (`suggested_title`, `suggested_category`, `suggested_description`, `suggested_condition`, `estimated_value_min_pkr`, `estimated_value_max_pkr`, `tags`, `confidence`, `safety_flag`, `safety_reason`).
2. **Semantic & Value-Aware Exchange Matching (`recommend_exchange_matches`):** SQL candidate filtering + OpenAI structured ranking (with deterministic fallback) producing top 5 compatible swaps with `match_score`, `value_gap_pkr`, and plain-English rationale.

---

## 8. Data and Integrations

- **Database (PostgreSQL 16 + Alembic):** Extends `users`, `categories`, `cities`, `products`, and adds `shops`, `product_images`, `ai_analyses`, `ai_match_recommendations`, `exchange_requests`, `exchange_status_events`, `messages`, `exchange_reviews`, `moderation_logs`, and `email_notifications`.
- **Integration 1 — OpenAI API:** `openai` SDK in `services/ai_service.py` with structured outputs, Pydantic validation, and fallback handling.
- **Integration 2 — Resend API:** `resend` SDK in `services/email_service.py` sending transactional emails on offers, counteroffers/decisions, dual term confirmation, and completion, persisted in `email_notifications`.

---

## 9. Architecture

- **Frontend:** React 19 + Vite 6 + Tailwind CSS v4 on **Vercel**.
- **Backend:** FastAPI (`routers/` -> `services/` -> `crud.py` -> `models.py`/`schemas.py`) containerized with Docker on **Render**.
- **Database:** Managed **PostgreSQL 16**.

---

## 10. Reliability and Security

- `scrypt` password hashing, HS256 JWTs, strict IDOR/ownership checks, upload MIME/magic-byte & size checks, React JSX auto-escaping, DB invariants blocking unapproved publishing or unilateral exchange locking, structured logs, and graceful external-API fallbacks.

---

## 11. Testing and Success

- Automated `pytest` suite (`ruff`, `mypy`, `vite build`, Bruno) + runnable **24-case AI Evaluation Suite** (`backend/evals/run_ai_eval.py`: 14 Vision recognition/safety cases + 10 compatibility matching cases) producing measured schema validity (`>=95%`), category accuracy (`>=85%`), and match relevance (`>=80%`).

---

## 12. Plan and Risks

- Phased execution: Milestone A (DB & Backend API + OpenAI/Resend + Pytest) -> Milestone B (Frontend UI) -> Milestone C (24-Case AI Eval + Bruno + Vercel/Render Deployment & 5-Min Demo).
- Key risks mitigated: AI hallucination (human review + Pydantic), Render ephemeral uploads (storage abstraction), Resend sandbox/outage (DB audit log + fail-open), concurrent swap races (`SELECT ... FOR UPDATE`).

---

## 13. Demo

- 5-minute live walkthrough: Problem & Live Vercel Storefront -> AI Vision Upload + Human Edit/Approve -> AI Match + Exchange Offer + Resend Email -> Counteroffer, Private Chat, Dual Confirmations & Review -> Admin Moderation Console & Logs -> Pytest + 24-Case AI Evaluation Results.
