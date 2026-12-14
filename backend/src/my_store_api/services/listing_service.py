from decimal import Decimal
from uuid import uuid4

from fastapi import HTTPException, status
from sqlmodel import Session

from .. import crud, crud_swap
from ..models import (
    AIAnalysis,
    HumanDecision,
    ListingStatus,
    MatchStatus,
    Product,
    ProductCondition,
    ProductImage,
    Shop,
    User,
    utc_now,
)
from ..schemas_swap import (
    AIAnalysisRead,
    ListingDraftCreate,
    ListingImageRead,
    ListingPublishRequest,
    ListingRead,
    ListingUpdate,
    MatchRecommendationRead,
)
from . import ai_service


def _require_owned_shop(session: Session, user: User) -> Shop:
    assert user.id is not None
    shop = crud_swap.get_shop_by_owner(session, user.id)
    if shop is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Create your personal Swap Point shop before adding listings.",
        )
    return shop


def _require_listing_owner(product: Product, user: User) -> None:
    if product.owner_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only modify your own listings.",
        )


def _to_ai_read(analysis: AIAnalysis | None) -> AIAnalysisRead | None:
    if analysis is None or analysis.analysis_id is None:
        return None
    return AIAnalysisRead(
        analysis_id=analysis.analysis_id,
        product_id=analysis.product_id,
        model_name=analysis.model_name,
        status=analysis.status,
        suggested_title=analysis.suggested_title,
        suggested_category=analysis.suggested_category,
        suggested_description=analysis.suggested_description,
        suggested_condition=analysis.suggested_condition,
        estimated_value_min_pkr=analysis.estimated_value_min_pkr,
        estimated_value_max_pkr=analysis.estimated_value_max_pkr,
        tags=analysis.tags,
        confidence=analysis.confidence,
        safety_flag=analysis.safety_flag,
        safety_reason=analysis.safety_reason,
        latency_ms=analysis.latency_ms,
        human_decision=analysis.human_decision,
        reviewed_at=analysis.reviewed_at,
        created_at=analysis.created_at,
    )


def build_listing_reads(
    session: Session, products: list[Product], *, include_ai: bool = False
) -> list[ListingRead]:
    if not products:
        return []
    cats = crud_swap.get_categories_map(session, [p.category_id for p in products])
    shops = crud_swap.get_shops_map(
        session, [p.shop_id for p in products if p.shop_id is not None]
    )
    owners = crud_swap.get_users_map(
        session, [p.owner_id for p in products if p.owner_id is not None]
    )
    city_ids = [s.city_id for s in shops.values() if s.city_id is not None]
    cities = crud_swap.get_cities_map(session, city_ids)

    results: list[ListingRead] = []
    for p in products:
        assert p.product_id is not None
        shop = shops.get(p.shop_id) if p.shop_id else None
        owner = owners.get(p.owner_id) if p.owner_id else None
        city = cities.get(shop.city_id) if shop and shop.city_id else None
        imgs = [
            ListingImageRead(
                image_id=img.image_id or 0,
                image_url=img.image_url,
                is_primary=img.is_primary,
                sort_order=img.sort_order,
            )
            for img in crud_swap.list_product_images(session, p.product_id)
        ]
        ai_read = (
            _to_ai_read(crud_swap.get_latest_ai_analysis(session, p.product_id))
            if include_ai
            else None
        )
        results.append(
            ListingRead(
                product_id=p.product_id,
                name=p.name,
                category_id=p.category_id,
                category_name=cats[p.category_id].name
                if p.category_id in cats
                else "General",
                shop_id=p.shop_id,
                shop_name=shop.name if shop else None,
                shop_slug=shop.slug if shop else None,
                owner_id=p.owner_id,
                owner_name=owner.name if owner else None,
                city_id=shop.city_id if shop else None,
                city_name=city.name if city else None,
                description=p.description,
                condition=p.condition,
                estimated_value_pkr=p.estimated_value_pkr or p.unit_price,
                currency=p.currency,
                desired_exchange=p.desired_exchange,
                listing_status=p.listing_status,
                image_url=p.image_url,
                image_alt=p.image_alt,
                images=imgs,
                latest_ai_analysis=ai_read,
                user_approved_at=p.user_approved_at,
                published_at=p.published_at,
            )
        )
    return results


def create_draft_listing(
    session: Session, user: User, payload: ListingDraftCreate
) -> ListingRead:
    assert user.id is not None
    shop = _require_owned_shop(session, user)
    if crud.get_category(session, payload.category_id) is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Category #{payload.category_id} not found.",
        )

    listing = Product(
        sku=f"SWP-{uuid4().hex[:8].upper()}",
        name=payload.name.strip(),
        category_id=payload.category_id,
        shop_id=shop.shop_id,
        owner_id=user.id,
        description=payload.description.strip() if payload.description else None,
        condition=payload.condition,
        estimated_value_pkr=payload.estimated_value_pkr,
        unit_price=payload.estimated_value_pkr,
        stock_quantity=1,
        desired_exchange=payload.desired_exchange.strip()
        if payload.desired_exchange
        else None,
        listing_status=ListingStatus.draft,
        image_alt=payload.name.strip(),
    )
    saved = crud.save_product(session, listing)
    return build_listing_reads(session, [saved], include_ai=True)[0]


def attach_listing_image(
    session: Session, product: Product, user: User, image_url: str
) -> ListingRead:
    _require_listing_owner(product, user)
    assert product.product_id is not None
    existing = crud_swap.list_product_images(session, product.product_id)
    is_first = len(existing) == 0
    img = ProductImage(
        product_id=product.product_id,
        image_url=image_url,
        is_primary=is_first,
        sort_order=len(existing),
    )
    session.add(img)
    if is_first or not product.image_url:
        product.image_url = image_url
        product.image_alt = product.name
        session.add(product)
    session.commit()
    session.refresh(product)
    return build_listing_reads(session, [product], include_ai=True)[0]


def run_ai_listing_analysis(
    session: Session, product: Product, user: User, notes: str | None
) -> AIAnalysisRead:
    _require_listing_owner(product, user)
    if not product.image_url and not notes and not product.description:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Upload a product image or provide notes before AI analysis.",
        )
    product.listing_status = ListingStatus.pending_ai
    session.add(product)
    session.commit()
    analysis = ai_service.analyze_product_image(session, product, notes=notes)
    product.listing_status = ListingStatus.pending_approval
    session.add(product)
    session.commit()
    result = _to_ai_read(analysis)
    assert result is not None
    return result


def _resolve_human_decision(
    session: Session,
    analysis: AIAnalysis | None,
    payload: ListingPublishRequest,
) -> HumanDecision:
    if payload.human_decision == HumanDecision.rejected:
        return HumanDecision.rejected
    if payload.human_decision == HumanDecision.edited:
        return HumanDecision.edited
    if analysis is None or not analysis.suggested_title:
        return HumanDecision.approved
    category = crud.get_category(session, payload.category_id)
    cat_name = category.name.strip().lower() if category else ""
    ai_cat = (analysis.suggested_category or "").strip().lower()
    ai_cond = analysis.suggested_condition or payload.condition
    ai_mid = (
        (
            Decimal(analysis.estimated_value_min_pkr or 0)
            + Decimal(analysis.estimated_value_max_pkr or 0)
        )
        / Decimal("2")
        if (analysis.estimated_value_min_pkr or analysis.estimated_value_max_pkr)
        else payload.estimated_value_pkr
    )
    changed = (
        payload.name.strip() != analysis.suggested_title.strip()
        or payload.description.strip() != (analysis.suggested_description or "").strip()
        or (bool(ai_cat) and cat_name != ai_cat)
        or payload.condition != ai_cond
        or abs(payload.estimated_value_pkr - ai_mid) > Decimal("1")
    )
    return HumanDecision.edited if changed else HumanDecision.approved


def publish_listing_with_approval(
    session: Session,
    product: Product,
    user: User,
    payload: ListingPublishRequest,
) -> ListingRead:
    """Apply mandatory human review before making any listing publicly active."""
    _require_listing_owner(product, user)
    assert product.product_id is not None
    if crud.get_category(session, payload.category_id) is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Category #{payload.category_id} not found.",
        )

    latest_ai = crud_swap.get_latest_ai_analysis(session, product.product_id)
    now = utc_now()
    if latest_ai is not None:
        latest_ai.human_decision = _resolve_human_decision(session, latest_ai, payload)
        latest_ai.reviewed_at = now
        session.add(latest_ai)

    product.name = payload.name.strip()
    product.category_id = payload.category_id
    product.description = payload.description.strip()
    product.condition = payload.condition
    product.estimated_value_pkr = payload.estimated_value_pkr
    product.unit_price = payload.estimated_value_pkr
    product.desired_exchange = (
        payload.desired_exchange.strip() if payload.desired_exchange else None
    )
    product.image_alt = product.name
    product.user_approved_at = now

    # WHY human moderation routing: Safety-flagged items never auto-delete or
    # auto-publish; they route to human moderators inside /admin.
    if payload.human_decision == HumanDecision.rejected:
        product.listing_status = ListingStatus.rejected
    elif latest_ai is not None and latest_ai.safety_flag:
        product.listing_status = ListingStatus.flagged
    else:
        product.listing_status = ListingStatus.active
        product.published_at = now

    saved = crud.save_product(session, product)
    if saved.listing_status == ListingStatus.active:
        ai_service.recommend_exchange_matches(session, saved)
    return build_listing_reads(session, [saved], include_ai=True)[0]


def update_owned_listing(
    session: Session, product: Product, user: User, payload: ListingUpdate
) -> ListingRead:
    _require_listing_owner(product, user)
    if product.listing_status in {ListingStatus.reserved, ListingStatus.exchanged}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Reserved or exchanged listings cannot be edited.",
        )
    if payload.category_id is not None:
        if crud.get_category(session, payload.category_id) is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Category #{payload.category_id} not found.",
            )
        product.category_id = payload.category_id
    if payload.name is not None:
        product.name = payload.name.strip()
    if payload.description is not None:
        product.description = payload.description.strip()
    if payload.condition is not None:
        product.condition = payload.condition
    if payload.estimated_value_pkr is not None:
        product.estimated_value_pkr = payload.estimated_value_pkr
        product.unit_price = payload.estimated_value_pkr
    if payload.desired_exchange is not None:
        product.desired_exchange = payload.desired_exchange.strip() or None
    return build_listing_reads(
        session, [crud.save_product(session, product)], include_ai=True
    )[0]


def delete_owned_listing(session: Session, product: Product, user: User) -> None:
    _require_listing_owner(product, user)
    if product.listing_status == ListingStatus.reserved:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete a listing currently reserved in an exchange.",
        )
    crud_swap.soft_delete_listing(session, product)


def get_listing_matches(
    session: Session, product: Product, *, refresh: bool = False
) -> list[MatchRecommendationRead]:
    assert product.product_id is not None
    recs = (
        ai_service.recommend_exchange_matches(session, product)
        if refresh
        else crud_swap.list_match_recommendations(session, product.product_id)
    )

    cand_ids = [r.candidate_product_id for r in recs]
    cand_map = crud_swap.get_products_map(session, cand_ids)
    active_cands = [
        cand_map[cid]
        for cid in cand_ids
        if cid in cand_map
        and cand_map[cid].deleted_at is None
        and cand_map[cid].listing_status == ListingStatus.active
    ]
    read_map = {lr.product_id: lr for lr in build_listing_reads(session, active_cands)}
    return [
        MatchRecommendationRead(
            recommendation_id=r.recommendation_id or 0,
            source_product_id=r.source_product_id,
            candidate_product_id=r.candidate_product_id,
            match_score=r.match_score,
            value_gap_pkr=r.value_gap_pkr,
            rationale=r.rationale,
            status=r.status,
            candidate_listing=read_map[r.candidate_product_id],
        )
        for r in recs
        if r.candidate_product_id in read_map
    ]


def update_match_status(
    session: Session,
    recommendation_id: int,
    user: User,
    new_status: MatchStatus,
) -> MatchStatus:
    rec = crud_swap.get_match_recommendation(session, recommendation_id)
    if rec is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Match recommendation not found.",
        )
    source = crud_swap.get_listing(session, rec.source_product_id)
    if source is None or source.owner_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the listing owner can update match recommendations.",
        )
    rec.status = new_status
    session.add(rec)
    session.commit()
    session.refresh(rec)
    return MatchStatus(rec.status)


def list_public_listings(
    session: Session,
    *,
    category_id: int | None = None,
    city_id: int | None = None,
    condition: ProductCondition | None = None,
    search: str | None = None,
    min_value: float | None = None,
    max_value: float | None = None,
    shop_id: int | None = None,
    limit: int = 50,
    offset: int = 0,
) -> list[ListingRead]:
    rows = crud_swap.list_marketplace_listings(
        session,
        category_id=category_id,
        city_id=city_id,
        condition=condition,
        search=search,
        min_value=min_value,
        max_value=max_value,
        shop_id=shop_id,
        listing_status=ListingStatus.active,
        limit=limit,
        offset=offset,
    )
    return build_listing_reads(session, rows)
