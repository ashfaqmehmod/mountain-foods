from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlmodel import Session

from . import crud, crud_swap
from .database import get_session
from .models import Category, ExchangeRequest, Order, Product, User, UserRole
from .services import auth_service

# WHY Annotated alias: Lets every route declare `session: SessionDep` instead
# of repeating `session: Session = Depends(get_session)` across endpoints.
SessionDep = Annotated[Session, Depends(get_session)]
bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
    session: SessionDep,
) -> User:
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )
    try:
        claims = auth_service.decode_access_token(credentials.credentials)
        user_id = int(claims["sub"])
    except (ValueError, KeyError, TypeError) as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token.",
        ) from exc

    user = crud.get_user_by_id(session, user_id)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account not found or inactive.",
        )
    if user.is_suspended:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is suspended.",
        )
    return user


CurrentUserDep = Annotated[User, Depends(get_current_user)]


def require_admin(current_user: CurrentUserDep) -> User:
    if current_user.role != UserRole.admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required.",
        )
    return current_user


AdminUserDep = Annotated[User, Depends(require_admin)]


def require_moderator(current_user: CurrentUserDep) -> User:
    if current_user.role not in {UserRole.admin, UserRole.moderator}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Moderator or admin access required.",
        )
    return current_user


ModeratorUserDep = Annotated[User, Depends(require_moderator)]


def require_customer(current_user: CurrentUserDep) -> User:
    # WHY separate customer dependency: Keeps store operator (`admin`) accounts
    # from placing customer orders or altering stock via checkout.
    if current_user.role != UserRole.customer:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only customer accounts can place orders.",
        )
    return current_user


CustomerUserDep = Annotated[User, Depends(require_customer)]


def get_category_or_404(category_id: int, session: SessionDep) -> Category:
    category = crud.get_category(session, category_id)
    if category is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Category not found"
        )
    return category


CategoryDep = Annotated[Category, Depends(get_category_or_404)]


def get_product_or_404(product_id: int, session: SessionDep) -> Product:
    product = crud.get_product(session, product_id)
    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Product not found"
        )
    return product


ProductDep = Annotated[Product, Depends(get_product_or_404)]


def get_order_or_404(order_id: int, session: SessionDep) -> Order:
    order = crud.get_order(session, order_id)
    if order is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Order not found"
        )
    return order


OrderDep = Annotated[Order, Depends(get_order_or_404)]


def get_exchange_or_404(exchange_id: int, session: SessionDep) -> ExchangeRequest:
    exchange = crud_swap.get_exchange(session, exchange_id)
    if exchange is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Exchange not found"
        )
    return exchange


ExchangeDep = Annotated[ExchangeRequest, Depends(get_exchange_or_404)]
