# Zaiqa Mart — Full-Stack E-Commerce & Admin Platform

A full-stack grocery and pantry e-commerce platform featuring a frosted-glass & deep-emerald customer storefront, guest-to-authenticated cart synchronization, strict role-based access control (`customer` vs. `admin`), and an operations Admin Console.

## Core Features
- **Customer Storefront (`/` & `/products/:id`):** Two-column hover category mega-dropdown (with Pantry Essentials Bundle shortcut), live product search, 12-item paginated catalog with pack-size badges and floating quick-add controls, dedicated product detail pages with related items, and a slide-over Cart Drawer featuring an animated `Rs. 2,500` free-delivery progress bar.
- **Guest-to-Auth Cart Handoff (`/cart`, `/login`, `/signup`, `/checkout`):** Unauthenticated shoppers store selections in `localStorage` (`guest_cart`), get prompted to log in or sign up at checkout, keep their cart items intact, and place orders directly via `POST /orders`.
- **Operator vs. Shopper Separation & Admin Console (`/admin`):** Protected two-column dashboard (`AdminRoute` + `AdminUserDep`) displaying live KPI cards, recent orders, low-stock restock shortcuts, modal product CRUD, and inline order status workflows (`Pending` -> `Confirmed` -> `Out for Delivery` -> `Delivered`). Admins browsing the storefront see **Admin Preview Mode** and receive `403 Forbidden` on `POST /orders`.
- **Layered Backend API:** Clean FastAPI architecture separating `routers/`, `services/`, `crud.py`, `models.py`, and `schemas.py` with PostgreSQL 16 and Alembic migrations.

## Tech Stack
- **Frontend:** React 19, Vite 6, React Router 7, Tailwind CSS v4
- **Backend:** Python 3.14+, FastAPI, SQLModel, Alembic, Pydantic Settings
- **Database & Infra:** PostgreSQL 16, Docker Compose
- **API Testing:** Bruno + Pytest (`ruff` + `mypy`)

## Project Structure
```text
my-store/
├── .agent/           # Universal AI agents, architecture rules, verification skills, and hooks
├── AGENTS.md         # Project-specific configuration and domain context
├── backend/          # FastAPI app, SQLModel models, Alembic migrations, seed.py, pytest suite
├── frontend/         # React + Vite storefront, checkout flow, and Admin Console
├── bruno/            # Bruno API collection (Health, Static, Auth, Storefront, Admin)
├── compose.yaml      # PostgreSQL 16 Docker service (port 5434)
└── README.md         # Repository overview and quick-start guide
```

## Quick Start

### 1. Start PostgreSQL
```powershell
docker compose up -d
```

### 2. Configure, Migrate, Seed & Run Backend
```powershell
Set-Location backend
Copy-Item .env.example .env
uv sync
uv run alembic upgrade head
uv run python seed.py
uv run fastapi dev
```
The API runs at `http://127.0.0.1:8000` (interactive OpenAPI docs at `http://127.0.0.1:8000/docs`).

### 3. Run Frontend
```powershell
Set-Location frontend
npm install
npm run dev
```
Visit `http://localhost:5173`.

## Local Demo Credentials
Configured via `SEED_ADMIN_PASSWORD` / `SEED_USER_PASSWORD` in `backend/.env` when running `backend/seed.py`:
- **Admin Console (`/admin`):** `admin@store.com` / `<SEED_ADMIN_PASSWORD from backend/.env>`
- **Customer Account:** `user@store.com` / `<SEED_USER_PASSWORD from backend/.env>`

## Key API Endpoints
| Area | Method & Path | Access | Description |
| :--- | :--- | :--- | :--- |
| Health | `GET /health` | Public | API and PostgreSQL health check |
| Auth | `POST /auth/signup`, `POST /auth/login`, `GET /auth/me` | Public / Bearer | JWT token & user profile (`customer` default on signup) |
| Catalog | `GET /categories`, `GET /products`, `GET /products/{id}` | Public | Category list, search/category filters, product details |
| Orders | `POST /orders`, `GET /orders/me`, `GET /orders/{id}` | Customer / Bearer | Place order (`customer` only) and list user orders |
| Admin | `POST /admin/categories`, `POST/PUT/DELETE /admin/products`, `GET /admin/orders`, `PATCH /admin/orders/{id}/status` | Admin (`403` otherwise) | Catalog CRUD and order status management |

## Verification
```powershell
Set-Location backend ; uv run ruff check src tests alembic seed.py ; uv run mypy src ; uv run pytest -v
Set-Location frontend ; npm run build
```
