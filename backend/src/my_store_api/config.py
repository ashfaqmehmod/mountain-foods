import logging
import secrets
from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

# WHY resolve().parents[2]: Finds `backend/.env` reliably regardless of which
# directory you run `fastapi dev`, `alembic`, or `pytest` from.
BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    # WHY empty default: Loaded from `backend/.env` at runtime; validated below.
    database_url: str = ""
    debug: bool = True
    # WHY default_factory: Generates an ephemeral secret if unset in env while
    # avoiding any hardcoded literal signing key in source control.
    jwt_secret_key: str = Field(default_factory=lambda: secrets.token_urlsafe(32))
    jwt_expire_minutes: int = 1440
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]

    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


# WHY lru_cache: Parses `.env` once and reuses the same Settings object across
# every request instead of re-reading the file on each call.
@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    if not settings.database_url:
        raise RuntimeError(
            "DATABASE_URL is not set. Configure it in backend/.env."
        )
    return settings


def configure_logging(*, debug: bool) -> None:
    level = logging.DEBUG if debug else logging.INFO
    logging.basicConfig(
        level=level,
        format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
    )
