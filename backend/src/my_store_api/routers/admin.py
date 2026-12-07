from typing import Annotated, Any

from fastapi import APIRouter, Query, Response, status

from .. import crud
from ..dependencies import AdminUserDep, OrderDep, ProductDep, SessionDep
from ..models import OrderStatus
from ..schemas import (
    CategoryCreate,
    CategoryRead,
    OrderDetail,
    OrderStatusUpdate,
    ProductCreate,
    ProductRead,
    ProductReplace,
)
from ..services import catalog_service, order_service

router = APIRouter(prefix="/admin", tags=["admin"])


@router.post(
    "/categories",
    response_model=CategoryRead,
    status_code=status.HTTP_201_CREATED,
)
def admin_create_category(
    payload: CategoryCreate,
    _admin: AdminUserDep,
    session: SessionDep,
) -> Any:
    return catalog_service.create_category(session, payload)


@router.post(
    "/products",
    response_model=ProductRead,
    status_code=status.HTTP_201_CREATED,
)
def admin_create_product(
    payload: ProductCreate,
    _admin: AdminUserDep,
    session: SessionDep,
) -> Any:
    return catalog_service.create_product(session, payload)


@router.put("/products/{product_id}", response_model=ProductRead)
def admin_replace_product(
    product: ProductDep,
    payload: ProductReplace,
    _admin: AdminUserDep,
    session: SessionDep,
) -> Any:
    return catalog_service.replace_product(session, product, payload)


@router.delete("/products/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_product(
    product: ProductDep,
    _admin: AdminUserDep,
    session: SessionDep,
) -> Response:
    catalog_service.soft_delete_product(session, product)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/orders", response_model=list[OrderDetail])
def admin_list_orders(
    _admin: AdminUserDep,
    session: SessionDep,
    order_status: Annotated[OrderStatus | None, Query(alias="status")] = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> Any:
    return crud.list_orders(
        session, order_status=order_status, limit=limit, offset=offset
    )


@router.patch("/orders/{order_id}/status", response_model=OrderDetail)
def admin_update_order_status(
    order: OrderDep,
    payload: OrderStatusUpdate,
    _admin: AdminUserDep,
    session: SessionDep,
) -> Any:
    return order_service.update_order_status(session, order, payload.status)
