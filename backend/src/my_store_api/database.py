from collections.abc import Generator

from sqlmodel import Session, create_engine

from .config import get_settings

settings = get_settings()

# WHY pool_pre_ping: Tests stale database connections before using them so the
# API recovers automatically if PostgreSQL restarts.
engine = create_engine(
    settings.database_url,
    echo=settings.debug,
    pool_pre_ping=True,
)


# WHY yield generator: FastAPI automatically closes the database session after
# each request finishes, even if an exception occurs inside the route handler.
def get_session() -> Generator[Session]:
    with Session(engine) as session:
        yield session
