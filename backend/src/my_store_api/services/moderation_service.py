from fastapi import HTTPException, status
from sqlmodel import Session, col, func, select

from .. import crud_swap
from ..models import (
    AIAnalysis,
    EmailNotification,
    EmailStatus,
    ExchangeRequest,
    ExchangeStatus,
    ListingStatus,
    ModerationLog,
    Product,
    Shop,
    User,
    utc_now,
)
from ..schemas_swap import (
    AIAnalysisRead,
    EmailNotificationRead,
    ModerationListingDecision,
    ModerationLogRead,
    ModerationOverviewRead,
    UserSuspendRequest,
)


def get_moderation_overview(session: Session) -> ModerationOverviewRead:
    total_users = int(
        session.exec(
            select(func.count()).select_from(User).where(col(User.deleted_at).is_(None))
        ).one()
    )
    total_shops = int(
        session.exec(
            select(func.count()).select_from(Shop).where(col(Shop.deleted_at).is_(None))
        ).one()
    )
    active_listings = int(
        session.exec(
            select(func.count())
            .select_from(Product)
            .where(
                Product.listing_status == ListingStatus.active,
                col(Product.owner_id).is_not(None),
                col(Product.deleted_at).is_(None),
            )
        ).one()
    )
    flagged_listings = int(
        session.exec(
            select(func.count())
            .select_from(Product)
            .where(
                Product.listing_status == ListingStatus.flagged,
                col(Product.owner_id).is_not(None),
                col(Product.deleted_at).is_(None),
            )
        ).one()
    )
    total_exchanges = int(
        session.exec(
            select(func.count())
            .select_from(ExchangeRequest)
            .where(col(ExchangeRequest.deleted_at).is_(None))
        ).one()
    )
    completed_exchanges = int(
        session.exec(
            select(func.count())
            .select_from(ExchangeRequest)
            .where(
                ExchangeRequest.status == ExchangeStatus.completed,
                col(ExchangeRequest.deleted_at).is_(None),
            )
        ).one()
    )
    ai_count = int(session.exec(select(func.count()).select_from(AIAnalysis)).one())
    emails_sent = int(
        session.exec(
            select(func.count())
            .select_from(EmailNotification)
            .where(EmailNotification.status == EmailStatus.sent)
        ).one()
    )
    return ModerationOverviewRead(
        total_users=total_users,
        total_shops=total_shops,
        active_listings=active_listings,
        flagged_listings=flagged_listings,
        total_exchanges=total_exchanges,
        completed_exchanges=completed_exchanges,
        ai_analyses_count=ai_count,
        emails_sent_count=emails_sent,
    )


def moderate_listing(
    session: Session,
    *,
    actor: User,
    product: Product,
    payload: ModerationListingDecision,
) -> Product:
    assert actor.id is not None and product.product_id is not None
    if payload.listing_status not in {
        ListingStatus.active,
        ListingStatus.flagged,
        ListingStatus.rejected,
    }:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Moderators can set listings to active, flagged, or rejected.",
        )
    product.listing_status = payload.listing_status
    if payload.listing_status == ListingStatus.active and product.published_at is None:
        product.published_at = utc_now()
    session.add(product)
    session.add(
        ModerationLog(
            actor_id=actor.id,
            target_type="product",
            target_id=product.product_id,
            action=f"set_{payload.listing_status.value}",
            reason=payload.reason,
        )
    )
    session.commit()
    session.refresh(product)
    return product


def update_user_suspension(
    session: Session,
    *,
    actor: User,
    target_user_id: int,
    payload: UserSuspendRequest,
) -> User:
    assert actor.id is not None
    target = session.get(User, target_user_id)
    if target is None or target.deleted_at is not None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="User not found."
        )
    if target.id == actor.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot suspend your own account.",
        )
    target.is_suspended = payload.is_suspended
    session.add(target)
    session.add(
        ModerationLog(
            actor_id=actor.id,
            target_type="user",
            target_id=target_user_id,
            action="suspend" if payload.is_suspended else "reinstate",
            reason=payload.reason,
        )
    )
    session.commit()
    session.refresh(target)
    return target


def list_ai_logs(session: Session) -> list[AIAnalysisRead]:
    rows = crud_swap.list_recent_ai_analyses(session)
    return [
        AIAnalysisRead(
            analysis_id=r.analysis_id or 0,
            product_id=r.product_id,
            model_name=r.model_name,
            status=r.status,
            suggested_title=r.suggested_title,
            suggested_category=r.suggested_category,
            suggested_description=r.suggested_description,
            suggested_condition=r.suggested_condition,
            estimated_value_min_pkr=r.estimated_value_min_pkr,
            estimated_value_max_pkr=r.estimated_value_max_pkr,
            tags=r.tags,
            confidence=r.confidence,
            safety_flag=r.safety_flag,
            safety_reason=r.safety_reason,
            latency_ms=r.latency_ms,
            human_decision=r.human_decision,
            reviewed_at=r.reviewed_at,
            created_at=r.created_at,
        )
        for r in rows
    ]


def list_email_logs(session: Session) -> list[EmailNotificationRead]:
    rows = crud_swap.list_recent_emails(session)
    return [
        EmailNotificationRead(
            notification_id=r.notification_id or 0,
            recipient_email=r.recipient_email,
            event_type=r.event_type,
            subject=r.subject,
            provider=r.provider,
            provider_message_id=r.provider_message_id,
            status=r.status,
            error_message=r.error_message,
            created_at=r.created_at,
        )
        for r in rows
    ]


def list_moderation_log_reads(session: Session) -> list[ModerationLogRead]:
    rows = crud_swap.list_moderation_logs(session)
    users = crud_swap.get_users_map(session, [r.actor_id for r in rows])
    return [
        ModerationLogRead(
            log_id=r.log_id or 0,
            actor_id=r.actor_id,
            actor_name=users[r.actor_id].name if r.actor_id in users else "Moderator",
            target_type=r.target_type,
            target_id=r.target_id,
            action=r.action,
            reason=r.reason,
            created_at=r.created_at,
        )
        for r in rows
    ]
