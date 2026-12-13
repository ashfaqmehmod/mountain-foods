from datetime import datetime
from decimal import Decimal

from pydantic import Field
from sqlmodel import SQLModel

from .models import (
    AIAnalysisStatus,
    CashDirection,
    EmailStatus,
    ExchangeStatus,
    HumanDecision,
    ListingStatus,
    MatchStatus,
    ProductCondition,
    UserRole,
)


class CityRead(SQLModel):
    city_id: int
    name: str
    province: str


class ProfileRead(SQLModel):
    id: int
    name: str
    email: str
    role: UserRole
    city_id: int | None = None
    city_name: str | None = None
    phone: str | None = None
    bio: str | None = None
    is_suspended: bool = False
    shop_id: int | None = None
    shop_slug: str | None = None


class ProfileUpdate(SQLModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    city_id: int | None = Field(default=None, gt=0)
    phone: str | None = Field(default=None, max_length=40)
    bio: str | None = Field(default=None, max_length=600)


class ShopUpsert(SQLModel):
    name: str = Field(min_length=2, max_length=120)
    slug: str | None = Field(default=None, min_length=2, max_length=80)
    city_id: int | None = Field(default=None, gt=0)
    bio: str | None = Field(default=None, max_length=800)
    contact_note: str | None = Field(default=None, max_length=240)


class ShopSummaryRead(SQLModel):
    shop_id: int
    owner_id: int
    owner_name: str
    name: str
    slug: str
    city_id: int | None = None
    city_name: str | None = None
    bio: str | None = None
    contact_note: str | None = None
    active_listing_count: int = 0
    completed_swap_count: int = 0
    average_rating: float | None = None
    review_count: int = 0
    created_at: datetime


class ListingImageRead(SQLModel):
    image_id: int
    image_url: str
    is_primary: bool
    sort_order: int


class AIAnalysisRead(SQLModel):
    analysis_id: int
    product_id: int
    model_name: str
    status: AIAnalysisStatus
    suggested_title: str | None = None
    suggested_category: str | None = None
    suggested_description: str | None = None
    suggested_condition: ProductCondition | None = None
    estimated_value_min_pkr: int | None = None
    estimated_value_max_pkr: int | None = None
    tags: list[str] = Field(default_factory=list)
    confidence: float = 0.0
    safety_flag: bool = False
    safety_reason: str | None = None
    latency_ms: int = 0
    human_decision: HumanDecision
    reviewed_at: datetime | None = None
    created_at: datetime


class ListingDraftCreate(SQLModel):
    name: str = Field(min_length=2, max_length=120)
    category_id: int = Field(gt=0)
    description: str | None = Field(default=None, max_length=1500)
    condition: ProductCondition = ProductCondition.good
    estimated_value_pkr: Decimal = Field(
        default=Decimal("0"), max_digits=10, decimal_places=2, ge=0
    )
    desired_exchange: str | None = Field(default=None, max_length=500)


class ListingUpdate(SQLModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    category_id: int | None = Field(default=None, gt=0)
    description: str | None = Field(default=None, max_length=1500)
    condition: ProductCondition | None = None
    estimated_value_pkr: Decimal | None = Field(
        default=None, max_digits=10, decimal_places=2, ge=0
    )
    desired_exchange: str | None = Field(default=None, max_length=500)


class ListingPublishRequest(SQLModel):
    name: str = Field(min_length=2, max_length=120)
    category_id: int = Field(gt=0)
    description: str = Field(min_length=10, max_length=1500)
    condition: ProductCondition = ProductCondition.good
    estimated_value_pkr: Decimal = Field(max_digits=10, decimal_places=2, ge=0)
    desired_exchange: str | None = Field(default=None, max_length=500)
    human_decision: HumanDecision = HumanDecision.approved


class ListingAnalyzeRequest(SQLModel):
    notes: str | None = Field(default=None, max_length=500)


class ListingRead(SQLModel):
    product_id: int
    name: str
    category_id: int
    category_name: str
    shop_id: int | None = None
    shop_name: str | None = None
    shop_slug: str | None = None
    owner_id: int | None = None
    owner_name: str | None = None
    city_id: int | None = None
    city_name: str | None = None
    description: str | None = None
    condition: ProductCondition
    estimated_value_pkr: Decimal
    currency: str
    desired_exchange: str | None = None
    listing_status: ListingStatus
    image_url: str | None = None
    image_alt: str | None = None
    images: list[ListingImageRead] = Field(default_factory=list)
    latest_ai_analysis: AIAnalysisRead | None = None
    user_approved_at: datetime | None = None
    published_at: datetime | None = None


class MatchRecommendationRead(SQLModel):
    recommendation_id: int
    source_product_id: int
    candidate_product_id: int
    match_score: int
    value_gap_pkr: Decimal
    rationale: str
    status: MatchStatus
    candidate_listing: ListingRead


class MatchStatusUpdate(SQLModel):
    status: MatchStatus


class ExchangeCreate(SQLModel):
    offered_product_id: int = Field(gt=0)
    requested_product_id: int = Field(gt=0)
    cash_topup_pkr: Decimal = Field(
        default=Decimal("0"), max_digits=10, decimal_places=2, ge=0
    )
    cash_direction: CashDirection = CashDirection.none
    note: str | None = Field(default=None, max_length=500)


class ExchangeRespondRequest(SQLModel):
    action: str = Field(pattern="^(accept|reject|counteroffer)$")
    cash_topup_pkr: Decimal | None = Field(
        default=None, max_digits=10, decimal_places=2, ge=0
    )
    cash_direction: CashDirection | None = None
    offered_product_id: int | None = Field(default=None, gt=0)
    note: str | None = Field(default=None, max_length=500)


class ExchangeNoteRequest(SQLModel):
    note: str | None = Field(default=None, max_length=500)


class MessageCreate(SQLModel):
    body: str = Field(min_length=1, max_length=2000)


class MessageRead(SQLModel):
    message_id: int
    exchange_id: int
    sender_id: int
    sender_name: str
    body: str
    created_at: datetime


class ExchangeStatusEventRead(SQLModel):
    event_id: int
    actor_id: int
    actor_name: str
    from_status: ExchangeStatus | None = None
    to_status: ExchangeStatus
    note: str | None = None
    created_at: datetime


class ExchangeReviewCreate(SQLModel):
    rating: int = Field(ge=1, le=5)
    comment: str | None = Field(default=None, max_length=600)


class ExchangeReviewRead(SQLModel):
    review_id: int
    exchange_id: int
    reviewer_id: int
    reviewer_name: str
    reviewee_id: int
    rating: int
    comment: str | None = None
    created_at: datetime


class ExchangeRead(SQLModel):
    exchange_id: int
    proposer_id: int
    proposer_name: str
    receiver_id: int
    receiver_name: str
    offered_product_id: int
    offered_product_name: str
    offered_product_image: str | None = None
    offered_product_value_pkr: Decimal
    requested_product_id: int
    requested_product_name: str
    requested_product_image: str | None = None
    requested_product_value_pkr: Decimal
    cash_topup_pkr: Decimal
    cash_direction: CashDirection
    status: ExchangeStatus
    proposer_terms_confirmed_at: datetime | None = None
    receiver_terms_confirmed_at: datetime | None = None
    proposer_completed_at: datetime | None = None
    receiver_completed_at: datetime | None = None
    handoff_notes: str | None = None
    created_at: datetime
    updated_at: datetime
    events: list[ExchangeStatusEventRead] = Field(default_factory=list)
    reviews: list[ExchangeReviewRead] = Field(default_factory=list)


class ShopDetailRead(ShopSummaryRead):
    listings: list[ListingRead] = Field(default_factory=list)
    reviews: list[ExchangeReviewRead] = Field(default_factory=list)


class ModerationListingDecision(SQLModel):
    listing_status: ListingStatus
    reason: str | None = Field(default=None, max_length=400)


class UserSuspendRequest(SQLModel):
    is_suspended: bool
    reason: str | None = Field(default=None, max_length=400)


class ModerationLogRead(SQLModel):
    log_id: int
    actor_id: int
    actor_name: str
    target_type: str
    target_id: int
    action: str
    reason: str | None = None
    created_at: datetime


class EmailNotificationRead(SQLModel):
    notification_id: int
    recipient_email: str
    event_type: str
    subject: str
    provider: str
    provider_message_id: str | None = None
    status: EmailStatus
    error_message: str | None = None
    created_at: datetime


class ModerationOverviewRead(SQLModel):
    total_users: int
    total_shops: int
    active_listings: int
    flagged_listings: int
    total_exchanges: int
    completed_exchanges: int
    ai_analyses_count: int
    emails_sent_count: int
