from typing import Any

from fastapi import APIRouter

from .. import crud
from ..dependencies import CategoryDep, SessionDep
from ..schemas import CategoryRead

router = APIRouter(prefix="/categories", tags=["categories"])


@router.get("", response_model=list[CategoryRead])
def list_categories(session: SessionDep) -> Any:
    return crud.list_categories(session)


@router.get("/{category_id}", response_model=CategoryRead)
def get_category(category: CategoryDep) -> Any:
    return category
