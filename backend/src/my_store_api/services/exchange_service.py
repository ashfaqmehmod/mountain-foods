from html import escape

from fastapi import HTTPException, status
from sqlmodel import Session

from .. import crud_swap
from ..config import get_settings
from ..models import (
    CashDirection,
    ExchangeRequest,
    ExchangeReview,
    ExchangeStatus,
    ExchangeStatusEvent,
    ListingStatus,
    Message,
    Product,
    User,
    utc_now,
)
from ..schemas_swap import (
    ExchangeCreate,
    ExchangeRead,
    ExchangeRespondRequest,
    ExchangeReviewCreate,
    ExchangeReviewRead,
    ExchangeStatusEventRead,
    MessageRead,
)
from . import email_service


def _require_participant(exchange: ExchangeRequest, user: User) -> None:
    if user.id not in {exchange.proposer_id, exchange.receiver_id}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only exchange participants can access this negotiation.",
        )


def _record_status_event(
    session: Session,
    *,
    exchange_id: int,
    actor_id: int,
    from_status: ExchangeStatus | None,
    to_status: ExchangeStatus,
    note: str | None = None,
) -> None:
    event = ExchangeStatusEvent(
        exchange_id=exchange_id,
        actor_id=actor_id,
        from_status=from_status,
        to_status=to_status,
        note=note,
    )
    session.add(event)


def _notify_user_email(
    session: Session,
    *,
    recipient: User | None,
    event_type: str,
    subject: str,
    summary_line: str,
    exchange_id: int,
) -> None:
    if recipient is None:
        return
    base_url = get_settings().app_public_url.rstrip("/")
    link = f"{base_url}/exchanges/{exchange_id}"
    html_body = (
        f"<p>Hello {escape(recipient.name)},</p>"
        f"<p>{escape(summary_line)}</p>"
        f'<p><a href="{escape(link)}">'
        f"Open Exchange #{exchange_id} on Swap Point</a></p>"
    )
    email_service.send_exchange_email(
        session,
        recipient_email=recipient.email,
        event_type=event_type,
        subject=subject,
        html_body=html_body,
    )


def build_exchange_read(session: Session, exchange: ExchangeRequest) -> ExchangeRead:
    assert exchange.exchange_id is not None
    events = crud_swap.list_exchange_events(session, exchange.exchange_id)
    reviews = crud_swap.list_exchange_reviews(session, exchange.exchange_id)
    user_ids = [
        exchange.proposer_id,
        exchange.receiver_id,
        *[e.actor_id for e in events],
        *[r.reviewer_id for r in reviews],
    ]
    users = crud_swap.get_users_map(session, user_ids)
    prods = crud_swap.get_products_map(
        session, [exchange.offered_product_id, exchange.requested_product_id]
    )
    offered = prods.get(exchange.offered_product_id)
    requested = prods.get(exchange.requested_product_id)
    return ExchangeRead(
        exchange_id=exchange.exchange_id,
        proposer_id=exchange.proposer_id,
        proposer_name=users[exchange.proposer_id].name
        if exchange.proposer_id in users
        else "Member",
        receiver_id=exchange.receiver_id,
        receiver_name=users[exchange.receiver_id].name
        if exchange.receiver_id in users
        else "Member",
        offered_product_id=exchange.offered_product_id,
        offered_product_name=offered.name if offered else "Unavailable Item",
        offered_product_image=offered.image_url if offered else None,
        offered_product_value_pkr=(offered.estimated_value_pkr or offered.unit_price)
        if offered
        else exchange.cash_topup_pkr,
        requested_product_id=exchange.requested_product_id,
        requested_product_name=requested.name if requested else "Unavailable Item",
        requested_product_image=requested.image_url if requested else None,
        requested_product_value_pkr=(
            requested.estimated_value_pkr or requested.unit_price
        )
        if requested
        else exchange.cash_topup_pkr,
        cash_topup_pkr=exchange.cash_topup_pkr,
        cash_direction=exchange.cash_direction,
        status=exchange.status,
        proposer_terms_confirmed_at=exchange.proposer_terms_confirmed_at,
        receiver_terms_confirmed_at=exchange.receiver_terms_confirmed_at,
        proposer_completed_at=exchange.proposer_completed_at,
        receiver_completed_at=exchange.receiver_completed_at,
        handoff_notes=exchange.handoff_notes,
        created_at=exchange.created_at,
        updated_at=exchange.updated_at,
        events=[
            ExchangeStatusEventRead(
                event_id=e.event_id or 0,
                actor_id=e.actor_id,
                actor_name=users[e.actor_id].name if e.actor_id in users else "Member",
                from_status=e.from_status,
                to_status=e.to_status,
                note=e.note,
                created_at=e.created_at,
            )
            for e in events
        ],
        reviews=[
            ExchangeReviewRead(
                review_id=r.review_id or 0,
                exchange_id=r.exchange_id,
                reviewer_id=r.reviewer_id,
                reviewer_name=users[r.reviewer_id].name
                if r.reviewer_id in users
                else "Member",
                reviewee_id=r.reviewee_id,
                rating=r.rating,
                comment=r.comment,
                created_at=r.created_at,
            )
            for r in reviews
        ],
    )


def _validate_offer_items(
    session: Session, user: User, payload: ExchangeCreate
) -> tuple[Product, Product]:
    if payload.offered_product_id == payload.requested_product_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot propose an exchange for the same item.",
        )
    offered = crud_swap.get_listing(session, payload.offered_product_id)
    requested = crud_swap.get_listing(session, payload.requested_product_id)
    if offered is None or requested is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Offered or requested listing not found.",
        )
    if offered.owner_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You must own the offered listing.",
        )
    if requested.owner_id is None or requested.owner_id == user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot propose an exchange on your own listing.",
        )
    if (
        offered.listing_status != ListingStatus.active
        or requested.listing_status != ListingStatus.active
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Both listings must be active to propose an exchange.",
        )
    return offered, requested


def propose_exchange(
    session: Session, user: User, payload: ExchangeCreate
) -> ExchangeRead:
    assert user.id is not None
    offered, requested = _validate_offer_items(session, user, payload)
    assert requested.owner_id is not None
    direction = (
        CashDirection.none if payload.cash_topup_pkr == 0 else payload.cash_direction
    )
    if payload.cash_topup_pkr > 0 and direction == CashDirection.none:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Specify cash_direction when cash_topup_pkr is greater than 0.",
        )

    exchange = ExchangeRequest(
        proposer_id=user.id,
        receiver_id=requested.owner_id,
        offered_product_id=payload.offered_product_id,
        requested_product_id=payload.requested_product_id,
        cash_topup_pkr=payload.cash_topup_pkr,
        cash_direction=direction,
        status=ExchangeStatus.pending,
    )
    session.add(exchange)
    session.flush()
    assert exchange.exchange_id is not None

    _record_status_event(
        session,
        exchange_id=exchange.exchange_id,
        actor_id=user.id,
        from_status=None,
        to_status=ExchangeStatus.pending,
        note=payload.note,
    )
    if payload.note:
        session.add(
            Message(
                exchange_id=exchange.exchange_id,
                sender_id=user.id,
                body=payload.note.strip(),
            )
        )
    session.commit()

    receiver = session.get(User, requested.owner_id)
    _notify_user_email(
        session,
        recipient=receiver,
        event_type="exchange_offer_received",
        subject=f"New Swap Point Offer for {requested.name}",
        summary_line=(
            f"{user.name} offered '{offered.name}' in exchange for "
            f"'{requested.name}' (cash top-up: Rs. {payload.cash_topup_pkr})."
        ),
        exchange_id=exchange.exchange_id,
    )
    return build_exchange_read(session, exchange)


def _apply_counteroffer_terms(
    session: Session,
    exchange: ExchangeRequest,
    user: User,
    payload: ExchangeRespondRequest,
) -> ExchangeStatus:
    if payload.cash_topup_pkr is not None:
        exchange.cash_topup_pkr = payload.cash_topup_pkr
    if exchange.cash_topup_pkr == 0:
        exchange.cash_direction = CashDirection.none
    elif payload.cash_direction is not None:
        exchange.cash_direction = payload.cash_direction
    if payload.offered_product_id is not None:
        alt = crud_swap.get_listing(session, payload.offered_product_id)
        if alt is None or alt.listing_status != ListingStatus.active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Counteroffer item must be an active listing.",
            )
        if user.id == exchange.proposer_id and alt.owner_id == user.id:
            exchange.offered_product_id = payload.offered_product_id
    exchange.proposer_terms_confirmed_at = None
    exchange.receiver_terms_confirmed_at = None
    return ExchangeStatus.counteroffered


def respond_to_exchange(
    session: Session,
    exchange: ExchangeRequest,
    user: User,
    payload: ExchangeRespondRequest,
) -> ExchangeRead:
    assert user.id is not None and exchange.exchange_id is not None
    _require_participant(exchange, user)
    if exchange.status not in {
        ExchangeStatus.pending,
        ExchangeStatus.counteroffered,
        ExchangeStatus.negotiating,
    }:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot respond when exchange status is '{exchange.status}'.",
        )
    if (
        payload.action == "accept"
        and exchange.status == ExchangeStatus.pending
        and user.id != exchange.receiver_id
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the listing owner can accept an initial offer.",
        )

    prev = exchange.status
    if payload.action == "accept":
        next_status = ExchangeStatus.negotiating
    elif payload.action == "reject":
        next_status = ExchangeStatus.rejected
    else:
        next_status = _apply_counteroffer_terms(session, exchange, user, payload)

    exchange.status = next_status
    exchange.updated_at = utc_now()
    session.add(exchange)
    _record_status_event(
        session,
        exchange_id=exchange.exchange_id,
        actor_id=user.id,
        from_status=prev,
        to_status=next_status,
        note=payload.note,
    )
    session.commit()

    other_id = (
        exchange.receiver_id
        if user.id == exchange.proposer_id
        else exchange.proposer_id
    )
    _notify_user_email(
        session,
        recipient=session.get(User, other_id),
        event_type=f"exchange_{payload.action}",
        subject=f"Swap Point Exchange #{exchange.exchange_id} Updated",
        summary_line=(
            f"{user.name} chose '{payload.action}' on Exchange "
            f"#{exchange.exchange_id} (status: {next_status.value})."
        ),
        exchange_id=exchange.exchange_id,
    )
    return build_exchange_read(session, exchange)


def list_messages_for_participant(
    session: Session, exchange: ExchangeRequest, user: User
) -> list[MessageRead]:
    _require_participant(exchange, user)
    assert exchange.exchange_id is not None
    msgs = crud_swap.list_exchange_messages(session, exchange.exchange_id)
    users = crud_swap.get_users_map(session, [m.sender_id for m in msgs])
    return [
        MessageRead(
            message_id=m.message_id or 0,
            exchange_id=m.exchange_id,
            sender_id=m.sender_id,
            sender_name=users[m.sender_id].name if m.sender_id in users else "Member",
            body=m.body,
            created_at=m.created_at,
        )
        for m in msgs
    ]


def send_exchange_message(
    session: Session, exchange: ExchangeRequest, user: User, body: str
) -> MessageRead:
    _require_participant(exchange, user)
    assert user.id is not None and exchange.exchange_id is not None
    if exchange.status in {
        ExchangeStatus.rejected,
        ExchangeStatus.cancelled,
        ExchangeStatus.completed,
    }:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot send messages on a closed exchange.",
        )
    if exchange.status == ExchangeStatus.pending:
        exchange.status = ExchangeStatus.negotiating
        exchange.updated_at = utc_now()
        session.add(exchange)
    msg = Message(
        exchange_id=exchange.exchange_id, sender_id=user.id, body=body.strip()
    )
    session.add(msg)
    session.commit()
    session.refresh(msg)
    return MessageRead(
        message_id=msg.message_id or 0,
        exchange_id=msg.exchange_id,
        sender_id=msg.sender_id,
        sender_name=user.name,
        body=msg.body,
        created_at=msg.created_at,
    )


def _lock_and_reserve_both_listings(
    session: Session, exchange: ExchangeRequest
) -> None:
    ids = sorted([exchange.offered_product_id, exchange.requested_product_id])
    locked = [crud_swap.get_listing_for_update(session, pid) for pid in ids]
    for prod in locked:
        if prod is None or prod.listing_status != ListingStatus.active:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="One of the listings is no longer active.",
            )
    for prod in locked:
        assert prod is not None
        prod.listing_status = ListingStatus.reserved
        session.add(prod)


def confirm_final_terms(
    session: Session,
    exchange: ExchangeRequest,
    user: User,
    note: str | None = None,
) -> ExchangeRead:
    """Record human term sign-off; reserve listings only when BOTH confirm."""
    _require_participant(exchange, user)
    assert user.id is not None and exchange.exchange_id is not None
    if exchange.status not in {
        ExchangeStatus.pending,
        ExchangeStatus.counteroffered,
        ExchangeStatus.negotiating,
    }:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot confirm terms in status '{exchange.status}'.",
        )
    now = utc_now()
    if user.id == exchange.proposer_id:
        exchange.proposer_terms_confirmed_at = now
    else:
        exchange.receiver_terms_confirmed_at = now
    if note:
        exchange.handoff_notes = note.strip()

    both_confirmed = (
        exchange.proposer_terms_confirmed_at is not None
        and exchange.receiver_terms_confirmed_at is not None
    )
    prev = exchange.status
    if both_confirmed:
        _lock_and_reserve_both_listings(session, exchange)
        exchange.status = ExchangeStatus.terms_confirmed
    elif exchange.status in {
        ExchangeStatus.pending,
        ExchangeStatus.counteroffered,
    }:
        exchange.status = ExchangeStatus.negotiating

    exchange.updated_at = now
    session.add(exchange)
    _record_status_event(
        session,
        exchange_id=exchange.exchange_id,
        actor_id=user.id,
        from_status=prev,
        to_status=exchange.status,
        note="Both parties locked terms"
        if both_confirmed
        else "Waiting for counterparty term confirmation",
    )
    session.commit()

    if both_confirmed:
        for uid in (exchange.proposer_id, exchange.receiver_id):
            _notify_user_email(
                session,
                recipient=session.get(User, uid),
                event_type="exchange_terms_confirmed",
                subject=f"Swap Point Exchange #{exchange.exchange_id} Terms Locked",
                summary_line=(
                    f"Both parties confirmed Exchange #{exchange.exchange_id}. "
                    "Both listings are now reserved for your self-arranged handoff."
                ),
                exchange_id=exchange.exchange_id,
            )
    return build_exchange_read(session, exchange)


def confirm_exchange_completion(
    session: Session,
    exchange: ExchangeRequest,
    user: User,
    note: str | None = None,
) -> ExchangeRead:
    """Record human completion sign-off; mark exchanged only when BOTH confirm."""
    _require_participant(exchange, user)
    assert user.id is not None and exchange.exchange_id is not None
    if exchange.status != ExchangeStatus.terms_confirmed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Both parties must confirm final terms before completion.",
        )
    now = utc_now()
    if user.id == exchange.proposer_id:
        exchange.proposer_completed_at = now
    else:
        exchange.receiver_completed_at = now

    both_completed = (
        exchange.proposer_completed_at is not None
        and exchange.receiver_completed_at is not None
    )
    if both_completed:
        exchange.status = ExchangeStatus.completed
        for pid in (exchange.offered_product_id, exchange.requested_product_id):
            prod = crud_swap.get_listing(session, pid)
            if prod is not None:
                prod.listing_status = ListingStatus.exchanged
                session.add(prod)

    exchange.updated_at = now
    session.add(exchange)
    _record_status_event(
        session,
        exchange_id=exchange.exchange_id,
        actor_id=user.id,
        from_status=ExchangeStatus.terms_confirmed,
        to_status=exchange.status,
        note=note
        or (
            "Both parties confirmed completion"
            if both_completed
            else "Awaiting counterparty completion confirmation"
        ),
    )
    session.commit()

    if both_completed:
        for uid in (exchange.proposer_id, exchange.receiver_id):
            _notify_user_email(
                session,
                recipient=session.get(User, uid),
                event_type="exchange_completed",
                subject=f"Swap Point Exchange #{exchange.exchange_id} Completed!",
                summary_line=(
                    f"Exchange #{exchange.exchange_id} is complete. "
                    "Please leave a review for your swap partner."
                ),
                exchange_id=exchange.exchange_id,
            )
    return build_exchange_read(session, exchange)


def transition_cancel_or_dispute(
    session: Session,
    exchange: ExchangeRequest,
    user: User,
    *,
    target_status: ExchangeStatus,
    note: str | None = None,
) -> ExchangeRead:
    _require_participant(exchange, user)
    assert user.id is not None and exchange.exchange_id is not None
    if exchange.status in {
        ExchangeStatus.completed,
        ExchangeStatus.rejected,
        ExchangeStatus.cancelled,
    }:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Closed exchange ('{exchange.status}') cannot change.",
        )
    prev = exchange.status
    if prev == ExchangeStatus.terms_confirmed:
        for pid in (exchange.offered_product_id, exchange.requested_product_id):
            prod = crud_swap.get_listing(session, pid)
            if prod is not None and prod.listing_status == ListingStatus.reserved:
                prod.listing_status = ListingStatus.active
                session.add(prod)

    exchange.status = target_status
    exchange.updated_at = utc_now()
    session.add(exchange)
    _record_status_event(
        session,
        exchange_id=exchange.exchange_id,
        actor_id=user.id,
        from_status=prev,
        to_status=target_status,
        note=note,
    )
    session.commit()
    return build_exchange_read(session, exchange)


def create_exchange_review(
    session: Session,
    exchange: ExchangeRequest,
    user: User,
    payload: ExchangeReviewCreate,
) -> ExchangeReviewRead:
    _require_participant(exchange, user)
    assert user.id is not None and exchange.exchange_id is not None
    if exchange.status != ExchangeStatus.completed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Reviews are enabled only after both parties confirm completion.",
        )
    reviewee_id = (
        exchange.receiver_id
        if user.id == exchange.proposer_id
        else exchange.proposer_id
    )
    review = ExchangeReview(
        exchange_id=exchange.exchange_id,
        reviewer_id=user.id,
        reviewee_id=reviewee_id,
        rating=payload.rating,
        comment=payload.comment.strip() if payload.comment else None,
    )
    session.add(review)
    session.commit()
    session.refresh(review)
    return ExchangeReviewRead(
        review_id=review.review_id or 0,
        exchange_id=review.exchange_id,
        reviewer_id=review.reviewer_id,
        reviewer_name=user.name,
        reviewee_id=review.reviewee_id,
        rating=review.rating,
        comment=review.comment,
        created_at=review.created_at,
    )
