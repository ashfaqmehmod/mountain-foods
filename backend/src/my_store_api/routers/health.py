from fastapi import APIRouter, HTTPException, status
from sqlalchemy.exc import SQLAlchemyError

from .. import crud
from ..dependencies import SessionDep

router = APIRouter(prefix="/health", tags=["health"])


@router.get("")
def health_check(session: SessionDep) -> dict[str, str]:
    """Verify the API and PostgreSQL database connection are healthy."""
    try:
        is_connected = crud.check_database_connection(session)
    except SQLAlchemyError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection failed.",
        ) from exc

    if not is_connected:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database returned an unexpected health check result.",
        )
    return {"status": "ok", "database": "connected"}
