import json
import logging
import secrets
from functools import lru_cache
from pathlib import Path
from typing import Annotated

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

# WHY resolve().parents[2]: Finds `backend/.env` reliably regardless of which
# directory you run `fastapi dev`, `alembic`, or `pytest` from.
BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    # WHY empty default: Loaded from `backend/.env` at runtime; validated below.
    database_url: str = ""
    debug: bool = True
    environment: str = "development"
    # WHY default_factory: Generates an ephemeral secret if unset in env while
    # avoiding any hardcoded literal signing key in source control.
    jwt_secret_key: str = Field(default_factory=lambda: secrets.token_urlsafe(32))
    jwt_expire_minutes: int = 1440
    cors_origins: Annotated[list[str], NoDecode] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]
    openai_api_key: str = ""
    openai_vision_model: str = "gpt-4o-mini"
    openai_match_model: str = "gpt-4o-mini"
    openai_timeout_seconds: float = 15.0
    resend_api_key: str = ""
    email_from: str = "Swap Point <onboarding@resend.dev>"
    app_public_url: str = "http://localhost:5173"
    max_upload_bytes: int = 5 * 1024 * 1024

    @field_validator("database_url", mode="before")
    @classmethod
    def _normalize_database_url(cls, value: object) -> object:
        # WHY normalize: Render managed PostgreSQL provides `postgres://` or
        # `postgresql://`, whereas SQLAlchemy + psycopg3 expects `postgresql+psycopg://`.
        if isinstance(value, str):
            trimmed = value.strip()
            if trimmed.startswith("postgres://"):
                return "postgresql+psycopg://" + trimmed.removeprefix("postgres://")
            if trimmed.startswith("postgresql://") and "+psycopg" not in trimmed:
                return "postgresql+psycopg://" + trimmed.removeprefix("postgresql://")
            return trimmed
        return value

    @field_validator("cors_origins", mode="before")
    @classmethod
    def _parse_cors_origins(cls, value: object) -> object:
        if isinstance(value, str):
            raw = value.strip()
            if not raw:
                return []
            if raw.startswith("["):
                return json.loads(raw)
            return [origin.strip() for origin in raw.split(",") if origin.strip()]
        return value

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
        raise RuntimeError("DATABASE_URL is not set. Configure it in backend/.env.")
    return settings


def configure_logging(*, debug: bool) -> None:
    level = logging.DEBUG if debug else logging.INFO
    logging.basicConfig(
        level=level,
        format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
    )
