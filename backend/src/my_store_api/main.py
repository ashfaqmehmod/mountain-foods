# ============================================================================
# MY-STORE API — APPLICATION ENTRY POINT (main.py)
# ============================================================================
# Startup flow:
#   Step 1 -> Load settings from `.env` and configure structured logging
#   Step 2 -> Create the FastAPI app and attach CORS middleware for frontend/
#   Step 3 -> Register health, auth, storefront, and admin routers
#   Step 4 -> Mount `backend/static/` at `/static` for product/category images
#   Step 5 -> Attach request timing middleware and database error handlers
# ============================================================================

import logging
import time
from collections.abc import Awaitable, Callable

from fastapi import FastAPI, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.exc import IntegrityError

from .config import BACKEND_DIR, configure_logging, get_settings
from .routers import (
    admin,
    auth,
    categories,
    cities,
    exchanges,
    health,
    listings,
    moderation,
    orders,
    products,
    shops,
    suppliers,
)
from .services.storage_service import ensure_upload_dir

settings = get_settings()
configure_logging(debug=settings.debug)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Swap Point API",
    description="AI-powered peer-to-peer product exchange marketplace API.",
    version="0.2.0",
)

# WHY CORSMiddleware: Allows the Vite/React frontend running on localhost:5173
# to send authenticated fetch() requests to FastAPI on port 8000.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(auth.router)
app.include_router(cities.router)
app.include_router(shops.router)
app.include_router(categories.router)
app.include_router(suppliers.router)
app.include_router(products.router)
app.include_router(listings.router)
app.include_router(orders.router)
app.include_router(exchanges.router)
app.include_router(admin.router)
app.include_router(moderation.router)

# WHY StaticFiles mount: Serves product & category images from one backend
# location so PostgreSQL stores clean relative paths (`/static/images/...`).
STATIC_DIR = BACKEND_DIR / "static"
STATIC_DIR.mkdir(parents=True, exist_ok=True)
ensure_upload_dir()
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


@app.middleware("http")
async def log_requests(
    request: Request, call_next: Callable[[Request], Awaitable[Response]]
) -> Response:
    start_time = time.perf_counter()
    response = await call_next(request)
    elapsed_ms = (time.perf_counter() - start_time) * 1000

    logger.info(
        "%s %s completed in %.2fms with status %s",
        request.method,
        request.url.path,
        elapsed_ms,
        response.status_code,
    )
    return response


# WHY IntegrityError handler: Turns raw PostgreSQL unique/foreign-key crashes
# into a clean 409 Conflict JSON response instead of a 500 Internal Server Error.
@app.exception_handler(IntegrityError)
def handle_integrity_error(request: Request, exc: IntegrityError) -> JSONResponse:
    logger.warning("Integrity error on %s: %s", request.url.path, exc.orig)
    return JSONResponse(
        status_code=status.HTTP_409_CONFLICT,
        content={
            "detail": (
                "This conflicts with existing data, such as a duplicate value "
                "or a referenced record."
            )
        },
    )


@app.get("/")
def read_root() -> dict[str, str]:
    return {"app": "my-store API", "status": "running", "docs": "/docs"}
