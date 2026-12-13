from fastapi import APIRouter

from .. import crud_swap
from ..dependencies import SessionDep
from ..schemas_swap import CityRead

router = APIRouter(prefix="/cities", tags=["cities"])


@router.get("", response_model=list[CityRead])
def list_cities(session: SessionDep) -> list[CityRead]:
    return [
        CityRead(city_id=c.city_id or 0, name=c.name, province=c.province)
        for c in crud_swap.list_cities(session)
    ]
