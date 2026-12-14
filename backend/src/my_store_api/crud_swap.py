from collections.abc import Sequence

from sqlalchemy import func
from sqlmodel import Session, col, select

from .models import (
    AIAnalysis,
    AIMatchRecommendation,
    Category,
    City,
    EmailNotification,
    ExchangeRequest,
    ExchangeReview,
    ExchangeStatus,
    ExchangeStatusEvent,
    ListingStatus,
    MatchStatus,
    Message,
    ModerationLog,
    Product,
    ProductCondition,
    ProductImage,
    Shop,
    User,
    utc_now,
)


def list_cities(session: Session) -> list[City]:
    stmt = select(City).order_by(col(City.name))
    return list(session.exec(stmt).all())


def get_city(session: Session, city_id: int) -> City | None:
    return session.get(City, city_id)


def get_shop_by_owner(session: Session, owner_id: int) -> Shop | None:
    stmt = select(Shop).where(
        Shop.owner_id == owner_id,
        col(Shop.deleted_at).is_(None),
    )
    return session.exec(stmt).first()


def get_shop_by_slug(session: Session, slug: str) -> Shop | None:
    stmt = select(Shop).where(
        func.lower(Shop.slug) == slug.strip().lower(),
        col(Shop.deleted_at).is_(None),
    )
    return session.exec(stmt).first()


def list_shops(
    session: Session, *, city_id: int | None = None, limit: int = 50, offset: int = 0
) -> list[Shop]:
    stmt = select(Shop).where(col(Shop.deleted_at).is_(None))
    if city_id is not None:
        stmt = stmt.where(Shop.city_id == city_id)
    ordered = stmt.order_by(col(Shop.shop_id).desc()).offset(offset).limit(limit)
    return list(session.exec(ordered).all())


def save_shop(session: Session, shop: Shop) -> Shop:
    session.add(shop)
    session.commit()
    session.refresh(shop)
    return shop


def get_listing(session: Session, product_id: int) -> Product | None:
    product = session.get(Product, product_id)
    if product is None or product.deleted_at is not None or product.owner_id is None:
        return None
    return product


def get_listing_for_update(session: Session, product_id: int) -> Product | None:
    # WHY with_for_update: Prevents two concurrent exchanges from reserving
    # the exact same listing simultaneously during dual term confirmation.
    stmt = (
        select(Product)
        .where(
            Product.product_id == product_id,
            col(Product.deleted_at).is_(None),
        )
        .with_for_update()
    )
    return session.exec(stmt).first()


def list_marketplace_listings(
    session: Session,
    *,
    category_id: int | None = None,
    city_id: int | None = None,
    condition: ProductCondition | None = None,
    search: str | None = None,
    min_value: float | None = None,
    max_value: float | None = None,
    shop_id: int | None = None,
    owner_id: int | None = None,
    listing_status: ListingStatus | None = ListingStatus.active,
    limit: int = 50,
    offset: int = 0,
) -> list[Product]:
    stmt = select(Product).where(
        col(Product.deleted_at).is_(None),
        col(Product.owner_id).is_not(None),
    )
    if listing_status is not None:
        stmt = stmt.where(Product.listing_status == listing_status)
    if category_id is not None:
        stmt = stmt.where(Product.category_id == category_id)
    if shop_id is not None:
        stmt = stmt.where(Product.shop_id == shop_id)
    if owner_id is not None:
        stmt = stmt.where(Product.owner_id == owner_id)
    if condition is not None:
        stmt = stmt.where(Product.condition == condition)
    if city_id is not None:
        stmt = stmt.join(Shop, col(Product.shop_id) == col(Shop.shop_id)).where(
            Shop.city_id == city_id,
            col(Shop.deleted_at).is_(None),
        )
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            col(Product.name).ilike(pattern)
            | col(Product.description).ilike(pattern)
            | col(Product.desired_exchange).ilike(pattern)
        )
    if min_value is not None:
        stmt = stmt.where(Product.estimated_value_pkr >= min_value)
    if max_value is not None:
        stmt = stmt.where(Product.estimated_value_pkr <= max_value)
    ordered = stmt.order_by(col(Product.product_id).desc()).offset(offset).limit(limit)
    return list(session.exec(ordered).all())


def list_product_images(session: Session, product_id: int) -> list[ProductImage]:
    stmt = (
        select(ProductImage)
        .where(ProductImage.product_id == product_id)
        .order_by(col(ProductImage.sort_order), col(ProductImage.image_id))
    )
    return list(session.exec(stmt).all())


def get_latest_ai_analysis(session: Session, product_id: int) -> AIAnalysis | None:
    stmt = (
        select(AIAnalysis)
        .where(AIAnalysis.product_id == product_id)
        .order_by(col(AIAnalysis.analysis_id).desc())
        .limit(1)
    )
    return session.exec(stmt).first()


def list_match_recommendations(
    session: Session, source_product_id: int
) -> list[AIMatchRecommendation]:
    stmt = (
        select(AIMatchRecommendation)
        .where(
            AIMatchRecommendation.source_product_id == source_product_id,
            col(AIMatchRecommendation.status) != MatchStatus.dismissed,
        )
        .order_by(col(AIMatchRecommendation.match_score).desc())
    )
    return list(session.exec(stmt).all())


def clear_match_recommendations(session: Session, source_product_id: int) -> None:
    existing = list_match_recommendations(session, source_product_id)
    for row in existing:
        session.delete(row)
    session.flush()


def get_match_recommendation(
    session: Session, recommendation_id: int
) -> AIMatchRecommendation | None:
    return session.get(AIMatchRecommendation, recommendation_id)


def get_exchange(session: Session, exchange_id: int) -> ExchangeRequest | None:
    exchange = session.get(ExchangeRequest, exchange_id)
    if exchange is None or exchange.deleted_at is not None:
        return None
    return exchange


def list_user_exchanges(
    session: Session,
    user_id: int,
    limit: int = 50,
    offset: int = 0,
    status_filter: ExchangeStatus | None = None,
) -> list[ExchangeRequest]:
    stmt = select(ExchangeRequest).where(
        col(ExchangeRequest.deleted_at).is_(None),
        (ExchangeRequest.proposer_id == user_id)
        | (ExchangeRequest.receiver_id == user_id),
    )
    if status_filter is not None:
        stmt = stmt.where(ExchangeRequest.status == status_filter)
    stmt = (
        stmt.order_by(col(ExchangeRequest.updated_at).desc())
        .offset(offset)
        .limit(limit)
    )
    return list(session.exec(stmt).all())


def list_exchange_events(
    session: Session, exchange_id: int
) -> list[ExchangeStatusEvent]:
    stmt = (
        select(ExchangeStatusEvent)
        .where(ExchangeStatusEvent.exchange_id == exchange_id)
        .order_by(col(ExchangeStatusEvent.event_id))
    )
    return list(session.exec(stmt).all())


def list_exchange_messages(session: Session, exchange_id: int) -> list[Message]:
    stmt = (
        select(Message)
        .where(Message.exchange_id == exchange_id)
        .order_by(col(Message.message_id))
    )
    return list(session.exec(stmt).all())


def list_exchange_reviews(session: Session, exchange_id: int) -> list[ExchangeReview]:
    stmt = (
        select(ExchangeReview)
        .where(ExchangeReview.exchange_id == exchange_id)
        .order_by(col(ExchangeReview.review_id))
    )
    return list(session.exec(stmt).all())


def list_reviews_for_user(session: Session, reviewee_id: int) -> list[ExchangeReview]:
    stmt = (
        select(ExchangeReview)
        .where(ExchangeReview.reviewee_id == reviewee_id)
        .order_by(col(ExchangeReview.review_id).desc())
    )
    return list(session.exec(stmt).all())


def get_users_map(session: Session, user_ids: Sequence[int]) -> dict[int, User]:
    if not user_ids:
        return {}
    rows = session.exec(select(User).where(col(User.id).in_(set(user_ids)))).all()
    return {row.id: row for row in rows if row.id is not None}


def get_categories_map(
    session: Session, category_ids: Sequence[int]
) -> dict[int, Category]:
    if not category_ids:
        return {}
    rows = session.exec(
        select(Category).where(col(Category.category_id).in_(set(category_ids)))
    ).all()
    return {row.category_id: row for row in rows if row.category_id is not None}


def get_shops_map(session: Session, shop_ids: Sequence[int]) -> dict[int, Shop]:
    if not shop_ids:
        return {}
    rows = session.exec(select(Shop).where(col(Shop.shop_id).in_(set(shop_ids)))).all()
    return {row.shop_id: row for row in rows if row.shop_id is not None}


def get_cities_map(session: Session, city_ids: Sequence[int]) -> dict[int, City]:
    if not city_ids:
        return {}
    rows = session.exec(select(City).where(col(City.city_id).in_(set(city_ids)))).all()
    return {row.city_id: row for row in rows if row.city_id is not None}


def get_products_map(
    session: Session, product_ids: Sequence[int]
) -> dict[int, Product]:
    if not product_ids:
        return {}
    rows = session.exec(
        select(Product).where(col(Product.product_id).in_(set(product_ids)))
    ).all()
    return {row.product_id: row for row in rows if row.product_id is not None}


def list_recent_ai_analyses(session: Session, limit: int = 50) -> list[AIAnalysis]:
    stmt = select(AIAnalysis).order_by(col(AIAnalysis.analysis_id).desc()).limit(limit)
    return list(session.exec(stmt).all())


def list_recent_emails(session: Session, limit: int = 50) -> list[EmailNotification]:
    stmt = (
        select(EmailNotification)
        .order_by(col(EmailNotification.notification_id).desc())
        .limit(limit)
    )
    return list(session.exec(stmt).all())


def list_moderation_logs(session: Session, limit: int = 50) -> list[ModerationLog]:
    stmt = select(ModerationLog).order_by(col(ModerationLog.log_id).desc()).limit(limit)
    return list(session.exec(stmt).all())


def soft_delete_listing(session: Session, product: Product) -> None:
    product.deleted_at = utc_now()
    session.add(product)
    session.commit()
