FROM python:3.14-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project

COPY alembic.ini seed.py start.sh ./
COPY alembic ./alembic
COPY src ./src
COPY static ./static

RUN uv sync --frozen --no-dev && chmod +x /app/start.sh

EXPOSE 8000

CMD ["/app/start.sh"]
