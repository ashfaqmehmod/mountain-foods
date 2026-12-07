from datetime import timedelta
from decimal import Decimal

from fastapi import HTTPException, status
from sqlmodel import Session

from .. import crud
from ..models import Order, OrderItem, OrderStatus, Product, User, utc_now
from ..schemas import OrderCreate, OrderItemCreate

FREE_DELIVERY_THRESHOLD = Decimal("2500")
STANDARD_DELIVERY_FEE = Decimal("150")


def _merge_duplicate_items(raw_items: list[OrderItemCreate]) -> dict[int, int]:
    # WHY merge: `order_items` uses `(order_id, product_id)` as its composite PK.
    quantities: dict[int, int] = {}
    for item in raw_items:
        quantities[item.product_id] = (
            quantities.get(item.product_id, 0) + item.quantity
        )
    return quantities


def _reserve_single_product(
    session: Session, product_id: int, quantity: int
) -> tuple[OrderItem, Decimal]:
    product: Product | None = crud.get_product_for_update(session, product_id)
    if product is None or product.is_discontinued:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Product #{product_id} is unavailable.",
        )
    if product.stock_quantity < quantity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Insufficient stock for '{product.name}' "
                f"(requested {quantity}, available {product.stock_quantity})."
            ),
        )
    # WHY deduct inside same session: Rolls back automatically on any error.
    product.stock_quantity -= quantity
    session.add(product)
    line_item = OrderItem(
        product_id=product_id,
        quantity=quantity,
        unit_price=product.unit_price,
    )
    return line_item, product.unit_price * quantity


def _validate_and_reserve_items(
    session: Session, raw_items: list[OrderItemCreate]
) -> tuple[list[OrderItem], Decimal]:
    quantities = _merge_duplicate_items(raw_items)
    built_items: list[OrderItem] = []
    subtotal = Decimal("0")
    for product_id, quantity in sorted(quantities.items()):
        line_item, line_total = _reserve_single_product(
            session, product_id, quantity
        )
        built_items.append(line_item)
        subtotal += line_total
    return built_items, subtotal


def _calculate_delivery_fee(subtotal: Decimal) -> Decimal:
    if subtotal >= FREE_DELIVERY_THRESHOLD:
        return Decimal("0")
    return STANDARD_DELIVERY_FEE


def _sync_delivered_timestamp(order: Order) -> None:
    # WHY: PostgreSQL CHECK constraints require `(status = 'delivered') =
    # (delivered_at IS NOT NULL)` and `delivered_at > ordered_at`.
    if order.status == OrderStatus.delivered:
        if order.delivered_at is None:
            minimum_valid = order.ordered_at + timedelta(seconds=1)
            order.delivered_at = max(utc_now(), minimum_valid)
    else:
        order.delivered_at = None


def place_order(
    session: Session, current_user: User, payload: OrderCreate
) -> Order:
    assert current_user.id is not None
    order_items, subtotal = _validate_and_reserve_items(session, payload.items)
    delivery_fee = _calculate_delivery_fee(subtotal)

    order = Order(
        user_id=current_user.id,
        ordered_at=utc_now(),
        status=OrderStatus.pending,
        delivery_fee=delivery_fee,
        items=order_items,
    )
    _sync_delivered_timestamp(order)
    return crud.save_order(session, order)


def _restore_order_stock(session: Session, order: Order) -> None:
    # WHY sorted product_id locks: Matches checkout lock order to prevent deadlocks.
    for item in sorted(order.items, key=lambda entry: entry.product_id):
        product = crud.get_product_for_update(session, item.product_id)
        if product is not None:
            product.stock_quantity += item.quantity
            session.add(product)


def update_order_status(
    session: Session, order: Order, new_status: OrderStatus
) -> Order:
    if order.status == new_status:
        return order
    if order.status == OrderStatus.cancelled:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cancelled orders cannot be reopened.",
        )
    if order.status == OrderStatus.delivered:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Delivered orders cannot change status.",
        )
    if new_status == OrderStatus.cancelled:
        # WHY restore on cancel: Returns reserved inventory in the same transaction.
        _restore_order_stock(session, order)
    order.status = new_status
    _sync_delivered_timestamp(order)
    return crud.save_order(session, order)
