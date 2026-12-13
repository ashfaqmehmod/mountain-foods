from fastapi import APIRouter, Depends
from sqlmodel import col, select

from .. import crud_swap
from ..dependencies import (
    ModeratorUserDep,
    ProductDep,
    SessionDep,
    require_moderator,
)
from ..models import ExchangeRequest, ListingStatus
from ..schemas_swap import (
    AIAnalysisRead,
    EmailNotificationRead,
    ExchangeRead,
    ListingRead,
    ModerationListingDecision,
    ModerationLogRead,
    ModerationOverviewRead,
    UserSuspendRequest,
)
from ..services import exchange_service, listing_service, moderation_service

# WHY router-level require_moderator: Enforces auth/role checks before
# ProductDep or user_id lookups so non-moderators get 401/403 instead of 404.
router = APIRouter(
    prefix="/admin/moderation",
    tags=["moderation"],
    dependencies=[Depends(require_moderator)],
)


@router.get("/overview", response_model=ModerationOverviewRead)
def get_moderation_overview(session: SessionDep) -> ModerationOverviewRead:
    return moderation_service.get_moderation_overview(session)


@router.get("/listings", response_model=list[ListingRead])
def list_listings_for_moderation(
    session: SessionDep, listing_status: ListingStatus | None = None
) -> list[ListingRead]:
    rows = crud_swap.list_marketplace_listings(
        session, listing_status=listing_status, limit=100
    )
    return listing_service.build_listing_reads(session, rows, include_ai=True)


@router.patch("/listings/{product_id}", response_model=ListingRead)
def moderate_listing(
    product: ProductDep,
    payload: ModerationListingDecision,
    actor: ModeratorUserDep,
    session: SessionDep,
) -> ListingRead:
    updated = moderation_service.moderate_listing(
        session, actor=actor, product=product, payload=payload
    )
    return listing_service.build_listing_reads(session, [updated], include_ai=True)[0]


@router.get("/ai-logs", response_model=list[AIAnalysisRead])
def list_ai_logs(session: SessionDep) -> list[AIAnalysisRead]:
    return moderation_service.list_ai_logs(session)


@router.get("/email-logs", response_model=list[EmailNotificationRead])
def list_email_logs(session: SessionDep) -> list[EmailNotificationRead]:
    return moderation_service.list_email_logs(session)


@router.get("/exchanges", response_model=list[ExchangeRead])
def list_all_exchanges(session: SessionDep) -> list[ExchangeRead]:
    stmt = (
        select(ExchangeRequest)
        .where(col(ExchangeRequest.deleted_at).is_(None))
        .order_by(col(ExchangeRequest.updated_at).desc())
        .limit(100)
    )
    rows = list(session.exec(stmt).all())
    return [exchange_service.build_exchange_read(session, row) for row in rows]


@router.patch("/users/{user_id}/suspend")
def suspend_or_reinstate_user(
    user_id: int,
    payload: UserSuspendRequest,
    actor: ModeratorUserDep,
    session: SessionDep,
) -> dict[str, bool | int]:
    user = moderation_service.update_user_suspension(
        session, actor=actor, target_user_id=user_id, payload=payload
    )
    assert user.id is not None
    return {"user_id": user.id, "is_suspended": user.is_suspended}


@router.get("/logs", response_model=list[ModerationLogRead])
def list_moderation_logs(session: SessionDep) -> list[ModerationLogRead]:
    return moderation_service.list_moderation_log_reads(session)
