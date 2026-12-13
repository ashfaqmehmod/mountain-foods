from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, status

from .. import crud_swap
from ..dependencies import CurrentUserDep, SessionDep
from ..models import ListingStatus
from ..schemas_swap import (
    ProfileRead,
    ProfileUpdate,
    ShopDetailRead,
    ShopSummaryRead,
    ShopUpsert,
)
from ..services import listing_service, shop_service

router = APIRouter(tags=["shops & profiles"])


@router.get("/profile", response_model=ProfileRead)
def get_my_profile(current_user: CurrentUserDep, session: SessionDep) -> ProfileRead:
    return shop_service.get_profile(session, current_user)


@router.patch("/profile", response_model=ProfileRead)
def update_my_profile(
    payload: ProfileUpdate, current_user: CurrentUserDep, session: SessionDep
) -> ProfileRead:
    return shop_service.update_profile(session, current_user, payload)


@router.get("/shops", response_model=list[ShopSummaryRead])
def list_shops(
    session: SessionDep,
    city_id: int | None = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[ShopSummaryRead]:
    shops = crud_swap.list_shops(session, city_id=city_id, limit=limit, offset=offset)
    return [shop_service.build_shop_summary(session, s) for s in shops]


@router.get("/shops/me", response_model=ShopSummaryRead)
def get_my_shop(current_user: CurrentUserDep, session: SessionDep) -> ShopSummaryRead:
    assert current_user.id is not None
    shop = crud_swap.get_shop_by_owner(session, current_user.id)
    if shop is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="You have not created a personal shop yet.",
        )
    return shop_service.build_shop_summary(session, shop)


@router.post(
    "/shops/me",
    response_model=ShopSummaryRead,
    status_code=status.HTTP_201_CREATED,
)
def create_or_replace_my_shop(
    payload: ShopUpsert, current_user: CurrentUserDep, session: SessionDep
) -> ShopSummaryRead:
    return shop_service.upsert_my_shop(session, current_user, payload)


@router.patch("/shops/me", response_model=ShopSummaryRead)
def update_my_shop(
    payload: ShopUpsert, current_user: CurrentUserDep, session: SessionDep
) -> ShopSummaryRead:
    return shop_service.upsert_my_shop(session, current_user, payload)


@router.get("/shops/{slug}", response_model=ShopDetailRead)
def get_shop_by_slug(slug: str, session: SessionDep) -> ShopDetailRead:
    shop = crud_swap.get_shop_by_slug(session, slug)
    if shop is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Shop not found."
        )
    products = crud_swap.list_marketplace_listings(
        session,
        shop_id=shop.shop_id,
        listing_status=ListingStatus.active,
        limit=100,
    )
    listings = listing_service.build_listing_reads(session, products)
    return shop_service.get_shop_detail_by_slug(session, slug, listings)
