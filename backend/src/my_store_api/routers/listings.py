from typing import Annotated

from fastapi import APIRouter, File, HTTPException, Query, Response, UploadFile, status

from .. import crud_swap
from ..dependencies import CurrentUserDep, ProductDep, SessionDep
from ..models import ListingStatus, ProductCondition, UserRole
from ..schemas_swap import (
    AIAnalysisRead,
    ListingAnalyzeRequest,
    ListingDraftCreate,
    ListingPublishRequest,
    ListingRead,
    ListingUpdate,
    MatchRecommendationRead,
    MatchStatusUpdate,
)
from ..services import listing_service, storage_service

router = APIRouter(prefix="/listings", tags=["listings & ai"])


@router.get("", response_model=list[ListingRead])
def list_marketplace_listings(
    session: SessionDep,
    category_id: int | None = None,
    city_id: int | None = None,
    condition: ProductCondition | None = None,
    search: str | None = None,
    min_value: float | None = None,
    max_value: float | None = None,
    shop_id: int | None = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[ListingRead]:
    return listing_service.list_public_listings(
        session,
        category_id=category_id,
        city_id=city_id,
        condition=condition,
        search=search,
        min_value=min_value,
        max_value=max_value,
        shop_id=shop_id,
        limit=limit,
        offset=offset,
    )


@router.get("/me", response_model=list[ListingRead])
def list_my_listings(
    current_user: CurrentUserDep,
    session: SessionDep,
    listing_status: ListingStatus | None = None,
) -> list[ListingRead]:
    rows = crud_swap.list_marketplace_listings(
        session,
        owner_id=current_user.id,
        listing_status=listing_status,
        limit=100,
    )
    return listing_service.build_listing_reads(session, rows, include_ai=True)


@router.post(
    "",
    response_model=ListingRead,
    status_code=status.HTTP_201_CREATED,
)
def create_draft_listing(
    payload: ListingDraftCreate,
    current_user: CurrentUserDep,
    session: SessionDep,
) -> ListingRead:
    return listing_service.create_draft_listing(session, current_user, payload)


@router.get("/{product_id}", response_model=ListingRead)
def get_listing_detail(product: ProductDep, session: SessionDep) -> ListingRead:
    if product.listing_status != ListingStatus.active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Listing not found."
        )
    return listing_service.build_listing_reads(session, [product])[0]


@router.get("/{product_id}/manage", response_model=ListingRead)
# WHY current_user first: Enforces 401 before ProductDep looks up draft IDs.
def get_owned_listing_detail(
    current_user: CurrentUserDep, product: ProductDep, session: SessionDep
) -> ListingRead:
    if product.owner_id != current_user.id and current_user.role not in {
        UserRole.admin,
        UserRole.moderator,
    }:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the listing owner can manage this draft.",
        )
    return listing_service.build_listing_reads(session, [product], include_ai=True)[0]


@router.patch("/{product_id}", response_model=ListingRead)
def update_listing(
    current_user: CurrentUserDep,
    product: ProductDep,
    payload: ListingUpdate,
    session: SessionDep,
) -> ListingRead:
    return listing_service.update_owned_listing(session, product, current_user, payload)


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_listing(
    current_user: CurrentUserDep, product: ProductDep, session: SessionDep
) -> Response:
    listing_service.delete_owned_listing(session, product, current_user)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{product_id}/images", response_model=ListingRead)
async def upload_listing_image(
    current_user: CurrentUserDep,
    product: ProductDep,
    session: SessionDep,
    file: UploadFile = File(...),
) -> ListingRead:
    if product.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only upload images to your own listings.",
        )
    image_url = await storage_service.save_uploaded_product_image(file)
    return listing_service.attach_listing_image(
        session, product, current_user, image_url
    )


@router.post("/{product_id}/ai-analyze", response_model=AIAnalysisRead)
def ai_analyze_listing(
    current_user: CurrentUserDep,
    product: ProductDep,
    session: SessionDep,
    payload: ListingAnalyzeRequest | None = None,
) -> AIAnalysisRead:
    notes = payload.notes if payload else None
    return listing_service.run_ai_listing_analysis(
        session, product, current_user, notes
    )


@router.post("/{product_id}/publish", response_model=ListingRead)
def publish_listing(
    current_user: CurrentUserDep,
    product: ProductDep,
    payload: ListingPublishRequest,
    session: SessionDep,
) -> ListingRead:
    return listing_service.publish_listing_with_approval(
        session, product, current_user, payload
    )


@router.get("/{product_id}/matches", response_model=list[MatchRecommendationRead])
def get_listing_matches(
    current_user: CurrentUserDep, product: ProductDep, session: SessionDep
) -> list[MatchRecommendationRead]:
    if product.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the listing owner can view AI match recommendations.",
        )
    return listing_service.get_listing_matches(session, product, refresh=False)


@router.post(
    "/{product_id}/matches/refresh",
    response_model=list[MatchRecommendationRead],
)
def refresh_listing_matches(
    current_user: CurrentUserDep, product: ProductDep, session: SessionDep
) -> list[MatchRecommendationRead]:
    if product.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the listing owner can refresh AI matches.",
        )
    return listing_service.get_listing_matches(session, product, refresh=True)


@router.patch("/matches/{recommendation_id}")
def update_match_recommendation_status(
    current_user: CurrentUserDep,
    recommendation_id: int,
    payload: MatchStatusUpdate,
    session: SessionDep,
) -> dict[str, str]:
    updated = listing_service.update_match_status(
        session, recommendation_id, current_user, payload.status
    )
    return {"status": updated.value}
