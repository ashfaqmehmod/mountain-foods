from datetime import UTC, date, datetime
from decimal import Decimal
from enum import StrEnum
from typing import Any

from sqlalchemy import DateTime, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSONB
from sqlmodel import Field, Relationship, SQLModel


# WHY utc_now: Always stores timezone-aware UTC timestamps for `created_at`,
# `ordered_at`, `delivered_at`, and soft-delete `deleted_at` columns.
def utc_now() -> datetime:
    return datetime.now(UTC)


class UserRole(StrEnum):
    customer = "customer"
    moderator = "moderator"
    admin = "admin"


class ProductCondition(StrEnum):
    new = "new"
    like_new = "like_new"
    good = "good"
    fair = "fair"


class ListingStatus(StrEnum):
    draft = "draft"
    pending_ai = "pending_ai"
    pending_approval = "pending_approval"
    active = "active"
    reserved = "reserved"
    exchanged = "exchanged"
    flagged = "flagged"
    rejected = "rejected"


class AIAnalysisStatus(StrEnum):
    completed = "completed"
    failed = "failed"
    invalid_output = "invalid_output"


class HumanDecision(StrEnum):
    pending = "pending"
    approved = "approved"
    edited = "edited"
    rejected = "rejected"


class MatchStatus(StrEnum):
    suggested = "suggested"
    viewed = "viewed"
    dismissed = "dismissed"
    offered = "offered"


class CashDirection(StrEnum):
    none = "none"
    proposer_pays = "proposer_pays"
    receiver_pays = "receiver_pays"


class ExchangeStatus(StrEnum):
    pending = "pending"
    counteroffered = "counteroffered"
    negotiating = "negotiating"
    terms_confirmed = "terms_confirmed"
    completed = "completed"
    rejected = "rejected"
    cancelled = "cancelled"
    disputed = "disputed"


class EmailStatus(StrEnum):
    sent = "sent"
    failed = "failed"
    skipped = "skipped"


class OrderStatus(StrEnum):
    pending = "pending"
    confirmed = "confirmed"
    out_for_delivery = "out_for_delivery"
    delivered = "delivered"
    cancelled = "cancelled"


class PaymentMethod(StrEnum):
    cash = "cash"
    card = "card"
    jazzcash = "jazzcash"
    easypaisa = "easypaisa"


class User(SQLModel, table=True):
    __tablename__ = "users"

    id: int | None = Field(default=None, primary_key=True)
    name: str = Field(sa_type=Text)
    email: str = Field(sa_type=Text, unique=True, index=True)
    hashed_password: str = Field(sa_type=Text)
    role: UserRole = Field(default=UserRole.customer, sa_type=Text)
    city_id: int | None = Field(default=None, foreign_key="cities.city_id")
    phone: str | None = Field(default=None, sa_type=Text)
    bio: str | None = Field(default=None, sa_type=Text)
    is_suspended: bool = Field(default=False)
    created_at: datetime = Field(
        default_factory=utc_now, sa_type=DateTime(timezone=True)
    )
    # WHY deleted_at: Preserves historical orders tied to deactivated accounts.
    deleted_at: datetime | None = Field(default=None, sa_type=DateTime(timezone=True))


class City(SQLModel, table=True):
    __tablename__ = "cities"

    city_id: int | None = Field(default=None, primary_key=True)
    name: str = Field(sa_type=Text, unique=True)
    province: str = Field(sa_type=Text)


class Category(SQLModel, table=True):
    __tablename__ = "categories"

    category_id: int | None = Field(default=None, primary_key=True)
    # WHY unique=True: Prevents duplicate store categories in PostgreSQL.
    name: str = Field(sa_type=Text, unique=True)
    # WHY deleted_at: Enables soft delete so historical products remain linked.
    deleted_at: datetime | None = Field(default=None, sa_type=DateTime(timezone=True))


class Supplier(SQLModel, table=True):
    __tablename__ = "suppliers"

    supplier_id: int | None = Field(default=None, primary_key=True)
    name: str = Field(sa_type=Text, unique=True)
    city_id: int = Field(foreign_key="cities.city_id")
    phone: str = Field(sa_type=Text)


class Product(SQLModel, table=True):
    __tablename__ = "products"

    product_id: int | None = Field(default=None, primary_key=True)
    sku: str = Field(sa_type=Text, unique=True)
    name: str = Field(sa_type=Text)
    category_id: int = Field(foreign_key="categories.category_id")
    supplier_id: int | None = Field(default=None, foreign_key="suppliers.supplier_id")
    shop_id: int | None = Field(default=None, foreign_key="shops.shop_id", index=True)
    owner_id: int | None = Field(default=None, foreign_key="users.id", index=True)
    description: str | None = Field(default=None, sa_type=Text)
    condition: ProductCondition = Field(default=ProductCondition.good, sa_type=Text)
    estimated_value_pkr: Decimal = Field(
        default=Decimal("0"), max_digits=10, decimal_places=2
    )
    currency: str = Field(default="PKR", sa_type=Text)
    desired_exchange: str | None = Field(default=None, sa_type=Text)
    listing_status: ListingStatus = Field(
        default=ListingStatus.active, sa_type=Text, index=True
    )
    user_approved_at: datetime | None = Field(
        default=None, sa_type=DateTime(timezone=True)
    )
    published_at: datetime | None = Field(default=None, sa_type=DateTime(timezone=True))
    unit_price: Decimal = Field(max_digits=10, decimal_places=2)
    stock_quantity: int = Field(default=0)
    is_discontinued: bool = False
    attributes: dict[str, Any] = Field(default_factory=dict, sa_type=JSONB)
    image_url: str | None = Field(default=None, sa_type=Text)
    image_alt: str | None = Field(default=None, sa_type=Text)
    added_on: date = Field(default_factory=date.today)
    # WHY deleted_at: Soft delete keeps past order_items and reviews intact.
    deleted_at: datetime | None = Field(default=None, sa_type=DateTime(timezone=True))


class Customer(SQLModel, table=True):
    __tablename__ = "customers"

    customer_id: int | None = Field(default=None, primary_key=True)
    full_name: str = Field(sa_type=Text)
    email: str = Field(sa_type=Text, unique=True)
    phone: str | None = Field(default=None, sa_type=Text)
    city_id: int = Field(foreign_key="cities.city_id")
    referred_by: int | None = Field(
        default=None, foreign_key="customers.customer_id", ondelete="SET NULL"
    )
    signed_up_at: datetime = Field(sa_type=DateTime(timezone=True))
    is_active: bool = True
    deleted_at: datetime | None = Field(default=None, sa_type=DateTime(timezone=True))


class Rider(SQLModel, table=True):
    __tablename__ = "riders"

    rider_id: int | None = Field(default=None, primary_key=True)
    full_name: str = Field(sa_type=Text)
    city_id: int = Field(foreign_key="cities.city_id")
    vehicle: str = Field(sa_type=Text)
    hired_on: date


class DiscountCode(SQLModel, table=True):
    __tablename__ = "discount_codes"

    code: str = Field(sa_type=Text, primary_key=True)
    percent_off: int
    valid_from: date
    valid_to: date


class Order(SQLModel, table=True):
    __tablename__ = "orders"

    order_id: int | None = Field(default=None, primary_key=True)
    # WHY nullable user_id & customer_id: New authenticated storefront orders
    # link to `users.id`, while legacy seeded orders link to `customers`.
    user_id: int | None = Field(default=None, foreign_key="users.id", index=True)
    customer_id: int | None = Field(default=None, foreign_key="customers.customer_id")
    ordered_at: datetime = Field(
        default_factory=utc_now, sa_type=DateTime(timezone=True)
    )
    status: OrderStatus = Field(default=OrderStatus.pending, sa_type=Text)
    rider_id: int | None = Field(
        default=None, foreign_key="riders.rider_id", ondelete="SET NULL"
    )
    discount_code: str | None = Field(
        default=None, sa_type=Text, foreign_key="discount_codes.code"
    )
    delivery_fee: Decimal = Field(default=Decimal("0"), max_digits=10, decimal_places=2)
    delivered_at: datetime | None = Field(default=None, sa_type=DateTime(timezone=True))
    # WHY deleted_at: Enables soft delete without erasing order/payment history.
    deleted_at: datetime | None = Field(default=None, sa_type=DateTime(timezone=True))

    user: User | None = Relationship()
    customer: Customer | None = Relationship()
    # WHY cascade_delete=True: Lets PostgreSQL ON DELETE CASCADE remove child
    # `order_items` cleanly without setting their non-nullable PK to NULL.
    items: list[OrderItem] = Relationship(back_populates="order", cascade_delete=True)

    @property
    def customer_name(self) -> str:
        if self.user is not None:
            return self.user.name
        if self.customer is not None:
            return self.customer.full_name
        return "Guest"

    @property
    def items_total(self) -> Decimal:
        return sum((item.line_total for item in self.items), Decimal("0"))


class OrderItem(SQLModel, table=True):
    __tablename__ = "order_items"

    order_id: int | None = Field(
        default=None,
        foreign_key="orders.order_id",
        primary_key=True,
        ondelete="CASCADE",
    )
    product_id: int = Field(foreign_key="products.product_id", primary_key=True)
    quantity: int
    unit_price: Decimal = Field(max_digits=10, decimal_places=2)

    order: Order = Relationship(back_populates="items")
    product: Product = Relationship()

    @property
    def product_name(self) -> str:
        return self.product.name

    @property
    def line_total(self) -> Decimal:
        return self.unit_price * self.quantity


class Payment(SQLModel, table=True):
    __tablename__ = "payments"

    payment_id: int | None = Field(default=None, primary_key=True)
    order_id: int = Field(
        foreign_key="orders.order_id", unique=True, ondelete="CASCADE"
    )
    method: PaymentMethod = Field(sa_type=Text)
    amount: Decimal = Field(max_digits=10, decimal_places=2, ge=0)
    paid_at: datetime = Field(default_factory=utc_now, sa_type=DateTime(timezone=True))


class Review(SQLModel, table=True):
    __tablename__ = "reviews"

    review_id: int | None = Field(default=None, primary_key=True)
    order_id: int = Field(foreign_key="orders.order_id", ondelete="CASCADE")
    product_id: int = Field(foreign_key="products.product_id")
    rating: int = Field(ge=1, le=5)
    body: str | None = Field(default=None, sa_type=Text)
    details: dict[str, Any] = Field(default_factory=dict, sa_type=JSONB)
    created_at: datetime = Field(
        default_factory=utc_now, sa_type=DateTime(timezone=True)
    )


# ----------------------------------------------------------------------------
# SWAP POINT PEER-TO-PEER EXCHANGE DOMAIN MODELS
# ----------------------------------------------------------------------------


class Shop(SQLModel, table=True):
    __tablename__ = "shops"

    shop_id: int | None = Field(default=None, primary_key=True)
    owner_id: int = Field(foreign_key="users.id", unique=True, index=True)
    name: str = Field(sa_type=Text)
    slug: str = Field(sa_type=Text, unique=True, index=True)
    city_id: int | None = Field(default=None, foreign_key="cities.city_id")
    bio: str | None = Field(default=None, sa_type=Text)
    contact_note: str | None = Field(default=None, sa_type=Text)
    created_at: datetime = Field(
        default_factory=utc_now, sa_type=DateTime(timezone=True)
    )
    deleted_at: datetime | None = Field(default=None, sa_type=DateTime(timezone=True))


class ProductImage(SQLModel, table=True):
    __tablename__ = "product_images"

    image_id: int | None = Field(default=None, primary_key=True)
    product_id: int = Field(
        foreign_key="products.product_id", index=True, ondelete="CASCADE"
    )
    image_url: str = Field(sa_type=Text)
    is_primary: bool = True
    sort_order: int = 0
    created_at: datetime = Field(
        default_factory=utc_now, sa_type=DateTime(timezone=True)
    )


class AIAnalysis(SQLModel, table=True):
    __tablename__ = "ai_analyses"

    analysis_id: int | None = Field(default=None, primary_key=True)
    product_id: int = Field(
        foreign_key="products.product_id", index=True, ondelete="CASCADE"
    )
    model_name: str = Field(sa_type=Text)
    status: AIAnalysisStatus = Field(sa_type=Text)
    suggested_title: str | None = Field(default=None, sa_type=Text)
    suggested_category: str | None = Field(default=None, sa_type=Text)
    suggested_description: str | None = Field(default=None, sa_type=Text)
    suggested_condition: ProductCondition | None = Field(default=None, sa_type=Text)
    estimated_value_min_pkr: int | None = None
    estimated_value_max_pkr: int | None = None
    tags: list[str] = Field(default_factory=list, sa_type=JSONB)
    confidence: float = 0.0
    safety_flag: bool = False
    safety_reason: str | None = Field(default=None, sa_type=Text)
    raw_response: dict[str, Any] = Field(default_factory=dict, sa_type=JSONB)
    latency_ms: int = 0
    # WHY human_decision: Records explicit human review before listing activation.
    human_decision: HumanDecision = Field(default=HumanDecision.pending, sa_type=Text)
    reviewed_at: datetime | None = Field(default=None, sa_type=DateTime(timezone=True))
    created_at: datetime = Field(
        default_factory=utc_now, sa_type=DateTime(timezone=True)
    )


class AIMatchRecommendation(SQLModel, table=True):
    __tablename__ = "ai_match_recommendations"

    recommendation_id: int | None = Field(default=None, primary_key=True)
    source_product_id: int = Field(
        foreign_key="products.product_id", index=True, ondelete="CASCADE"
    )
    candidate_product_id: int = Field(
        foreign_key="products.product_id", index=True, ondelete="CASCADE"
    )
    match_score: int = Field(ge=0, le=100)
    value_gap_pkr: Decimal = Field(
        default=Decimal("0"), max_digits=10, decimal_places=2
    )
    rationale: str = Field(sa_type=Text)
    status: MatchStatus = Field(default=MatchStatus.suggested, sa_type=Text)
    created_at: datetime = Field(
        default_factory=utc_now, sa_type=DateTime(timezone=True)
    )


class ExchangeRequest(SQLModel, table=True):
    __tablename__ = "exchange_requests"

    exchange_id: int | None = Field(default=None, primary_key=True)
    proposer_id: int = Field(foreign_key="users.id", index=True)
    receiver_id: int = Field(foreign_key="users.id", index=True)
    offered_product_id: int = Field(foreign_key="products.product_id", index=True)
    requested_product_id: int = Field(foreign_key="products.product_id", index=True)
    cash_topup_pkr: Decimal = Field(
        default=Decimal("0"), max_digits=10, decimal_places=2, ge=0
    )
    cash_direction: CashDirection = Field(default=CashDirection.none, sa_type=Text)
    status: ExchangeStatus = Field(
        default=ExchangeStatus.pending, sa_type=Text, index=True
    )
    proposer_terms_confirmed_at: datetime | None = Field(
        default=None, sa_type=DateTime(timezone=True)
    )
    receiver_terms_confirmed_at: datetime | None = Field(
        default=None, sa_type=DateTime(timezone=True)
    )
    proposer_completed_at: datetime | None = Field(
        default=None, sa_type=DateTime(timezone=True)
    )
    receiver_completed_at: datetime | None = Field(
        default=None, sa_type=DateTime(timezone=True)
    )
    handoff_notes: str | None = Field(default=None, sa_type=Text)
    created_at: datetime = Field(
        default_factory=utc_now, sa_type=DateTime(timezone=True)
    )
    updated_at: datetime = Field(
        default_factory=utc_now, sa_type=DateTime(timezone=True)
    )
    deleted_at: datetime | None = Field(default=None, sa_type=DateTime(timezone=True))


class ExchangeStatusEvent(SQLModel, table=True):
    __tablename__ = "exchange_status_events"

    event_id: int | None = Field(default=None, primary_key=True)
    exchange_id: int = Field(
        foreign_key="exchange_requests.exchange_id",
        index=True,
        ondelete="CASCADE",
    )
    actor_id: int = Field(foreign_key="users.id")
    from_status: ExchangeStatus | None = Field(default=None, sa_type=Text)
    to_status: ExchangeStatus = Field(sa_type=Text)
    note: str | None = Field(default=None, sa_type=Text)
    created_at: datetime = Field(
        default_factory=utc_now, sa_type=DateTime(timezone=True)
    )


class Message(SQLModel, table=True):
    __tablename__ = "messages"

    message_id: int | None = Field(default=None, primary_key=True)
    exchange_id: int = Field(
        foreign_key="exchange_requests.exchange_id",
        index=True,
        ondelete="CASCADE",
    )
    sender_id: int = Field(foreign_key="users.id", index=True)
    body: str = Field(sa_type=Text)
    created_at: datetime = Field(
        default_factory=utc_now, sa_type=DateTime(timezone=True)
    )


class ExchangeReview(SQLModel, table=True):
    __tablename__ = "exchange_reviews"
    __table_args__ = (
        UniqueConstraint(
            "exchange_id",
            "reviewer_id",
            name="uq_exchange_review_per_user",
        ),
    )

    review_id: int | None = Field(default=None, primary_key=True)
    exchange_id: int = Field(
        foreign_key="exchange_requests.exchange_id",
        index=True,
        ondelete="CASCADE",
    )
    reviewer_id: int = Field(foreign_key="users.id", index=True)
    reviewee_id: int = Field(foreign_key="users.id", index=True)
    rating: int = Field(ge=1, le=5)
    comment: str | None = Field(default=None, sa_type=Text)
    created_at: datetime = Field(
        default_factory=utc_now, sa_type=DateTime(timezone=True)
    )


class ModerationLog(SQLModel, table=True):
    __tablename__ = "moderation_logs"

    log_id: int | None = Field(default=None, primary_key=True)
    actor_id: int = Field(foreign_key="users.id", index=True)
    target_type: str = Field(sa_type=Text)
    target_id: int
    action: str = Field(sa_type=Text)
    reason: str | None = Field(default=None, sa_type=Text)
    created_at: datetime = Field(
        default_factory=utc_now, sa_type=DateTime(timezone=True)
    )


class EmailNotification(SQLModel, table=True):
    __tablename__ = "email_notifications"

    notification_id: int | None = Field(default=None, primary_key=True)
    recipient_email: str = Field(sa_type=Text, index=True)
    event_type: str = Field(sa_type=Text)
    subject: str = Field(sa_type=Text)
    provider: str = Field(default="resend", sa_type=Text)
    provider_message_id: str | None = Field(default=None, sa_type=Text)
    status: EmailStatus = Field(sa_type=Text)
    error_message: str | None = Field(default=None, sa_type=Text)
    created_at: datetime = Field(
        default_factory=utc_now, sa_type=DateTime(timezone=True)
    )
