from typing import Annotated

from fastapi import APIRouter, Query, status

from .. import crud_swap
from ..dependencies import CurrentUserDep, ExchangeDep, SessionDep
from ..models import ExchangeStatus
from ..schemas_swap import (
    ExchangeCreate,
    ExchangeNoteRequest,
    ExchangeRead,
    ExchangeRespondRequest,
    ExchangeReviewCreate,
    ExchangeReviewRead,
    MessageCreate,
    MessageRead,
)
from ..services import exchange_service

router = APIRouter(prefix="/exchanges", tags=["exchanges & messaging"])


@router.get("", response_model=list[ExchangeRead])
def list_my_exchanges(
    current_user: CurrentUserDep,
    session: SessionDep,
    status_filter: ExchangeStatus | None = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[ExchangeRead]:
    assert current_user.id is not None
    rows = crud_swap.list_user_exchanges(
        session,
        current_user.id,
        limit=limit,
        offset=offset,
        status_filter=status_filter,
    )
    return [exchange_service.build_exchange_read(session, row) for row in rows]


@router.post(
    "",
    response_model=ExchangeRead,
    status_code=status.HTTP_201_CREATED,
)
def propose_exchange(
    payload: ExchangeCreate,
    current_user: CurrentUserDep,
    session: SessionDep,
) -> ExchangeRead:
    return exchange_service.propose_exchange(session, current_user, payload)


@router.get("/{exchange_id}", response_model=ExchangeRead)
def get_exchange_detail(
    current_user: CurrentUserDep, exchange: ExchangeDep, session: SessionDep
) -> ExchangeRead:
    if current_user.id not in {exchange.proposer_id, exchange.receiver_id}:
        from fastapi import HTTPException

        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only exchange participants can view this exchange.",
        )
    return exchange_service.build_exchange_read(session, exchange)


@router.patch("/{exchange_id}/respond", response_model=ExchangeRead)
def respond_to_exchange(
    current_user: CurrentUserDep,
    exchange: ExchangeDep,
    payload: ExchangeRespondRequest,
    session: SessionDep,
) -> ExchangeRead:
    return exchange_service.respond_to_exchange(
        session, exchange, current_user, payload
    )


@router.post("/{exchange_id}/confirm-terms", response_model=ExchangeRead)
def confirm_exchange_terms(
    current_user: CurrentUserDep,
    exchange: ExchangeDep,
    session: SessionDep,
    payload: ExchangeNoteRequest | None = None,
) -> ExchangeRead:
    return exchange_service.confirm_final_terms(
        session, exchange, current_user, note=payload.note if payload else None
    )


@router.post("/{exchange_id}/confirm-complete", response_model=ExchangeRead)
def confirm_exchange_complete(
    current_user: CurrentUserDep,
    exchange: ExchangeDep,
    session: SessionDep,
    payload: ExchangeNoteRequest | None = None,
) -> ExchangeRead:
    return exchange_service.confirm_exchange_completion(
        session, exchange, current_user, note=payload.note if payload else None
    )


@router.post("/{exchange_id}/cancel", response_model=ExchangeRead)
def cancel_exchange(
    current_user: CurrentUserDep,
    exchange: ExchangeDep,
    session: SessionDep,
    payload: ExchangeNoteRequest | None = None,
) -> ExchangeRead:
    return exchange_service.transition_cancel_or_dispute(
        session,
        exchange,
        current_user,
        target_status=ExchangeStatus.cancelled,
        note=payload.note if payload else None,
    )


@router.post("/{exchange_id}/dispute", response_model=ExchangeRead)
def dispute_exchange(
    current_user: CurrentUserDep,
    exchange: ExchangeDep,
    session: SessionDep,
    payload: ExchangeNoteRequest | None = None,
) -> ExchangeRead:
    return exchange_service.transition_cancel_or_dispute(
        session,
        exchange,
        current_user,
        target_status=ExchangeStatus.disputed,
        note=payload.note if payload else None,
    )


@router.get("/{exchange_id}/messages", response_model=list[MessageRead])
def list_exchange_messages(
    current_user: CurrentUserDep, exchange: ExchangeDep, session: SessionDep
) -> list[MessageRead]:
    return exchange_service.list_messages_for_participant(
        session, exchange, current_user
    )


@router.post(
    "/{exchange_id}/messages",
    response_model=MessageRead,
    status_code=status.HTTP_201_CREATED,
)
def send_exchange_message(
    current_user: CurrentUserDep,
    exchange: ExchangeDep,
    payload: MessageCreate,
    session: SessionDep,
) -> MessageRead:
    return exchange_service.send_exchange_message(
        session, exchange, current_user, payload.body
    )


@router.post(
    "/{exchange_id}/reviews",
    response_model=ExchangeReviewRead,
    status_code=status.HTTP_201_CREATED,
)
def submit_exchange_review(
    current_user: CurrentUserDep,
    exchange: ExchangeDep,
    payload: ExchangeReviewCreate,
    session: SessionDep,
) -> ExchangeReviewRead:
    return exchange_service.create_exchange_review(
        session, exchange, current_user, payload
    )
