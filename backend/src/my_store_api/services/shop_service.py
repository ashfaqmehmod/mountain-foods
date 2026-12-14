import re
from uuid import uuid4

from fastapi import HTTPException, status
from sqlmodel import Session, col, func, select

from .. import crud_swap
from ..models import (
    City,
    ExchangeRequest,
    ExchangeStatus,
    ListingStatus,
    Product,
    Shop,
    User,
)
from ..schemas_swap import (
    ExchangeReviewRead,
    ListingRead,
    ProfileRead,
    ProfileUpdate,
    ShopDetailRead,
    ShopSummaryRead,
    ShopUpsert,
)


def _slugify(value: str) -> str:
    cleaned = re.sub(r"[^a-z0-9]+", "-", value.strip().lower()).strip("-")
    return cleaned or f"shop-{uuid4().hex[:6]}"


def _validate_city(session: Session, city_id: int | None) -> City | None:
    if city_id is None:
        return None
    city = crud_swap.get_city(session, city_id)
    if city is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"City #{city_id} not found.",
        )
    return city


def get_profile(session: Session, user: User) -> ProfileRead:
    assert user.id is not None
    city = crud_swap.get_city(session, user.city_id) if user.city_id else None
    shop = crud_swap.get_shop_by_owner(session, user.id)
    return ProfileRead(
        id=user.id,
        name=user.name,
        email=user.email,
        role=user.role,
        city_id=user.city_id,
        city_name=city.name if city else None,
        phone=user.phone,
        bio=user.bio,
        is_suspended=user.is_suspended,
        shop_id=shop.shop_id if shop else None,
        shop_slug=shop.slug if shop else None,
    )


def update_profile(session: Session, user: User, payload: ProfileUpdate) -> ProfileRead:
    if payload.city_id is not None:
        _validate_city(session, payload.city_id)
        user.city_id = payload.city_id
    if payload.name is not None:
        user.name = payload.name.strip()
    if payload.phone is not None:
        user.phone = payload.phone.strip() or None
    if payload.bio is not None:
        user.bio = payload.bio.strip() or None
    session.add(user)
    session.commit()
    session.refresh(user)
    return get_profile(session, user)


def _count_completed_swaps(session: Session, owner_id: int) -> int:
    stmt = (
        select(func.count())
        .select_from(ExchangeRequest)
        .where(
            ExchangeRequest.status == ExchangeStatus.completed,
            col(ExchangeRequest.deleted_at).is_(None),
            (ExchangeRequest.proposer_id == owner_id)
            | (ExchangeRequest.receiver_id == owner_id),
        )
    )
    return int(session.exec(stmt).one())


def _count_active_shop_listings(session: Session, shop_id: int) -> int:
    stmt = (
        select(func.count())
        .select_from(Product)
        .where(
            Product.shop_id == shop_id,
            Product.listing_status == ListingStatus.active,
            col(Product.deleted_at).is_(None),
        )
    )
    return int(session.exec(stmt).one())


def build_shop_summary(session: Session, shop: Shop) -> ShopSummaryRead:
    assert shop.shop_id is not None
    owner = session.get(User, shop.owner_id)
    city = crud_swap.get_city(session, shop.city_id) if shop.city_id else None
    reviews = crud_swap.list_reviews_for_user(session, shop.owner_id)
    avg_rating = (
        round(sum(r.rating for r in reviews) / len(reviews), 2) if reviews else None
    )
    return ShopSummaryRead(
        shop_id=shop.shop_id,
        owner_id=shop.owner_id,
        owner_name=owner.name if owner else "Swap Member",
        name=shop.name,
        slug=shop.slug,
        city_id=shop.city_id,
        city_name=city.name if city else None,
        bio=shop.bio,
        contact_note=shop.contact_note,
        active_listing_count=_count_active_shop_listings(session, shop.shop_id),
        completed_swap_count=_count_completed_swaps(session, shop.owner_id),
        average_rating=avg_rating,
        review_count=len(reviews),
        created_at=shop.created_at,
    )


def upsert_my_shop(
    session: Session, user: User, payload: ShopUpsert
) -> ShopSummaryRead:
    assert user.id is not None
    existing = crud_swap.get_shop_by_owner(session, user.id)
    city_id = (
        payload.city_id
        if payload.city_id is not None
        else (existing.city_id if existing is not None else user.city_id)
    )
    _validate_city(session, city_id)
    if payload.slug is not None:
        desired_slug = _slugify(payload.slug)
    elif existing is not None:
        desired_slug = existing.slug
    else:
        desired_slug = _slugify(payload.name)

    slug_owner = crud_swap.get_shop_by_slug(session, desired_slug)
    if slug_owner is not None and (
        existing is None or slug_owner.shop_id != existing.shop_id
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Shop slug '{desired_slug}' is already taken.",
        )

    if existing is None:
        shop = Shop(
            owner_id=user.id,
            name=payload.name.strip(),
            slug=desired_slug,
            city_id=city_id,
            bio=payload.bio.strip() if payload.bio else None,
            contact_note=payload.contact_note.strip() if payload.contact_note else None,
        )
    else:
        shop = existing
        shop.name = payload.name.strip()
        shop.slug = desired_slug
        shop.city_id = city_id
        shop.bio = payload.bio.strip() if payload.bio else None
        shop.contact_note = (
            payload.contact_note.strip() if payload.contact_note else None
        )
    return build_shop_summary(session, crud_swap.save_shop(session, shop))


def get_shop_detail_by_slug(
    session: Session,
    slug: str,
    listings_loader: list[ListingRead],
) -> ShopDetailRead:
    shop = crud_swap.get_shop_by_slug(session, slug)
    if shop is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Shop not found."
        )
    summary = build_shop_summary(session, shop)
    reviews = crud_swap.list_reviews_for_user(session, shop.owner_id)
    users_map = crud_swap.get_users_map(session, [r.reviewer_id for r in reviews])
    review_reads = [
        ExchangeReviewRead(
            review_id=r.review_id or 0,
            exchange_id=r.exchange_id,
            reviewer_id=r.reviewer_id,
            reviewer_name=users_map[r.reviewer_id].name
            if r.reviewer_id in users_map
            else "Member",
            reviewee_id=r.reviewee_id,
            rating=r.rating,
            comment=r.comment,
            created_at=r.created_at,
        )
        for r in reviews
    ]
    return ShopDetailRead(
        **summary.model_dump(),
        listings=listings_loader,
        reviews=review_reads,
    )
