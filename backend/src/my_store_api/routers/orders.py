from typing import Any

from fastapi import APIRouter, HTTPException, status

from .. import crud
from ..dependencies import CurrentUserDep, CustomerUserDep, OrderDep, SessionDep
from ..models import UserRole
from ..schemas import OrderCreate, OrderDetail
from ..services import order_service

router = APIRouter(prefix="/orders", tags=["orders"])


@router.post("", response_model=OrderDetail, status_code=status.HTTP_201_CREATED)
def create_order(
    payload: OrderCreate,
    current_user: CustomerUserDep,
    session: SessionDep,
) -> Any:
    return order_service.place_order(session, current_user, payload)


@router.get("/me", response_model=list[OrderDetail])
def list_my_orders(
    current_user: CurrentUserDep,
    session: SessionDep,
) -> Any:
    return crud.list_orders(session, user_id=current_user.id, limit=100)


@router.get("/{order_id}", response_model=OrderDetail)
# WHY current_user first: Enforces 401 before OrderDep looks up order_id.
def get_order(current_user: CurrentUserDep, order: OrderDep) -> Any:
    if (
        current_user.role != UserRole.admin
        and order.user_id != current_user.id
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only view your own orders.",
        )
    return order
