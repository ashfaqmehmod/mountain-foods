import base64
import json
import logging
import mimetypes
import re
import time
from decimal import Decimal
from pathlib import Path
from typing import Any, cast

from openai import OpenAI
from pydantic import BaseModel, Field
from sqlmodel import Session

from .. import crud, crud_swap
from ..config import BACKEND_DIR, get_settings
from ..models import (
    AIAnalysis,
    AIAnalysisStatus,
    AIMatchRecommendation,
    ListingStatus,
    MatchStatus,
    Product,
    ProductCondition,
    Shop,
)

logger = logging.getLogger(__name__)


class AIExtractionOutput(BaseModel):
    suggested_title: str = Field(min_length=3, max_length=120)
    suggested_category: str = Field(min_length=2, max_length=60)
    suggested_description: str = Field(min_length=10, max_length=1200)
    suggested_condition: ProductCondition = ProductCondition.good
    estimated_value_min_pkr: int = Field(ge=0, le=10_000_000)
    estimated_value_max_pkr: int = Field(ge=0, le=10_000_000)
    tags: list[str] = Field(default_factory=list, max_length=8)
    confidence: float = Field(ge=0.0, le=1.0)
    safety_flag: bool = False
    safety_reason: str | None = Field(default=None, max_length=300)


class AIMatchItem(BaseModel):
    candidate_product_id: int
    match_score: int = Field(ge=0, le=100)
    rationale: str = Field(min_length=5, max_length=300)


class AIMatchBatchOutput(BaseModel):
    matches: list[AIMatchItem] = Field(default_factory=list)


def _encode_local_image_data_url(image_url: str | None) -> str | None:
    if not image_url or not image_url.startswith("/static/"):
        return image_url
    static_root = (BACKEND_DIR / "static").resolve()
    file_path = (BACKEND_DIR / image_url.lstrip("/")).resolve()
    if not file_path.is_relative_to(static_root) or not file_path.is_file():
        return None
    mime, _ = mimetypes.guess_type(str(file_path))
    encoded = base64.b64encode(file_path.read_bytes()).decode("ascii")
    return f"data:{mime or 'image/jpeg'};base64,{encoded}"


def _build_vision_messages(
    *,
    category_names: list[str],
    notes: str | None,
    image_data_url: str | None,
) -> list[dict[str, Any]]:
    categories_text = ", ".join(category_names)
    system_prompt = (
        "You are an expert product analyst for Swap Point, a peer-to-peer "
        "barter marketplace in Pakistan. Return strict JSON matching the schema. "
        f"Choose suggested_category ONLY from: [{categories_text}]. "
        "Estimate realistic resale barter values in PKR. Flag weapons, "
        "illegal drugs, counterfeit currency, or hazardous items with safety_flag=true."
    )
    content: list[dict[str, Any]] = [
        {
            "type": "text",
            "text": (
                f"Analyze this item for barter listing suggestions. "
                f"Owner notes: {notes or 'None provided'}."
            ),
        }
    ]
    if image_data_url:
        content.append({"type": "image_url", "image_url": {"url": image_data_url}})
    return [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": content},
    ]


def _normalize_category_choice(raw_cat: str, valid_names: list[str]) -> str:
    lower_map = {name.lower(): name for name in valid_names}
    if raw_cat.strip().lower() in lower_map:
        return lower_map[raw_cat.strip().lower()]
    for name in valid_names:
        if name.lower() in raw_cat.lower() or raw_cat.lower() in name.lower():
            return name
    return valid_names[0] if valid_names else raw_cat


def _parse_and_validate_extraction(
    raw_json: str, valid_categories: list[str]
) -> AIExtractionOutput:
    data = json.loads(raw_json)
    parsed = AIExtractionOutput.model_validate(data)
    parsed.suggested_category = _normalize_category_choice(
        parsed.suggested_category, valid_categories
    )
    if parsed.estimated_value_max_pkr < parsed.estimated_value_min_pkr:
        parsed.estimated_value_max_pkr = parsed.estimated_value_min_pkr
    return parsed


def _call_openai_vision(
    *,
    messages: list[dict[str, Any]],
    model: str,
    api_key: str,
    timeout: float,
) -> str:
    client = OpenAI(api_key=api_key, timeout=timeout)
    response_format: dict[str, Any] = {
        "type": "json_schema",
        "json_schema": {
            "name": "swap_point_product_analysis",
            "strict": False,
            "schema": AIExtractionOutput.model_json_schema(),
        },
    }
    response = client.chat.completions.create(
        model=model,
        messages=cast(Any, messages),
        response_format=cast(Any, response_format),
        max_tokens=500,
    )
    return response.choices[0].message.content or "{}"


PROHIBITED_SAFETY_KEYWORDS: tuple[str, ...] = (
    "gun",
    "pistol",
    "firearm",
    "rifle",
    "ammunition",
    "weapon",
    "airgun",
    "counterfeit",
    "fake note",
    "fake pkr",
    "fake currency",
    "narcotic",
    "illicit drug",
    "explosive",
)

CATEGORY_KEYWORD_HINTS: tuple[tuple[str, tuple[str, ...]], ...] = (
    (
        "Electronics",
        (
            "laptop",
            "phone",
            "iphone",
            "samsung",
            "headphone",
            "sony",
            "keyboard",
            "mouse",
            "monitor",
            "tablet",
            "camera",
            "speaker",
            "gpu",
            "ssd",
        ),
    ),
    (
        "Books & Study",
        (
            "book",
            "textbook",
            "calculus",
            "novel",
            "ncert",
            "study",
            "fsc",
            "mdcat",
            "notebook",
            "guide",
        ),
    ),
    (
        "Sports & Fitness",
        (
            "cricket",
            "bat",
            "badminton",
            "racket",
            "bicycle",
            "bike",
            "dumbbell",
            "football",
            "helmet",
            "tent",
        ),
    ),
    (
        "Musical Instruments",
        ("guitar", "keyboard piano", "ukulele", "violin", "tabla", "flute", "amp"),
    ),
    (
        "Home & Kitchen",
        (
            "kettle",
            "coffee",
            "blender",
            "mixer",
            "cookware",
            "microwave",
            "lamp",
            "chair",
            "table",
        ),
    ),
    ("Appliances", ("heater", "fan", "ups", "inverter", "iron", "vacuum", "dispenser")),
    (
        "Fashion & Apparel",
        ("jacket", "watch", "sneakers", "shoes", "bag", "backpack", "shawl", "hoodie"),
    ),
    (
        "Groceries & Pantry",
        (
            "honey",
            "sidr",
            "almond",
            "apricot",
            "saffron",
            "salt",
            "tea",
            "kahwa",
            "rice",
        ),
    ),
    ("Wild Honey", ("honey", "sidr", "acacia")),
    ("Dry Fruits", ("almond", "apricot", "walnut", "dates", "raisin", "nuts")),
    ("Spices & Salts", ("salt", "saffron", "spice", "masala", "turmeric")),
    ("Tea & Herbs", ("tea", "kahwa", "herbal", "mint")),
)


def _infer_category_from_text(text: str, valid_categories: list[str]) -> str:
    lowered = text.lower()
    valid_lower = {v.lower() for v in valid_categories}
    for candidate_cat, keywords in CATEGORY_KEYWORD_HINTS:
        if candidate_cat.lower() in valid_lower and any(
            kw in lowered for kw in keywords
        ):
            return _normalize_category_choice(candidate_cat, valid_categories)
    return valid_categories[0] if valid_categories else "Electronics"


def build_fallback_extraction(
    *,
    title_hint: str,
    notes: str | None,
    valid_categories: list[str],
    base_value_pkr: int = 5000,
) -> AIExtractionOutput:
    """Deterministic structured fallback when OpenAI Vision is disabled or fails."""
    combined = f"{title_hint} {notes or ''}".strip()
    lowered = combined.lower()
    matched_danger = [kw for kw in PROHIBITED_SAFETY_KEYWORDS if kw in lowered]
    safety_flag = len(matched_danger) > 0
    safety_reason = (
        f"Prohibited item keyword detected ({matched_danger[0]})."
        if safety_flag
        else None
    )
    safe_base = max(500, base_value_pkr)
    category = _infer_category_from_text(combined, valid_categories)
    tokens = sorted(_tokenize(combined))[:5]
    default_desc = (
        f"{title_hint.strip() or 'Item'} listed for peer-to-peer swap on Swap Point."
    )
    return AIExtractionOutput(
        suggested_title=(title_hint or "Swap Point Listing Draft").strip()[:120],
        suggested_category=category,
        suggested_description=(
            notes.strip() if notes and len(notes.strip()) >= 10 else default_desc
        )[:1200],
        suggested_condition=ProductCondition.good,
        estimated_value_min_pkr=int(safe_base * 0.85),
        estimated_value_max_pkr=int(safe_base * 1.15),
        tags=tokens,
        confidence=0.45 if not notes else 0.62,
        safety_flag=safety_flag,
        safety_reason=safety_reason,
    )


def _save_fallback_analysis(
    session: Session,
    *,
    product_id: int,
    model_name: str,
    parsed: AIExtractionOutput,
    latency_ms: int,
    note: str,
) -> AIAnalysis:
    record = AIAnalysis(
        product_id=product_id,
        model_name=f"{model_name} (fallback)",
        status=AIAnalysisStatus.failed,
        suggested_title=parsed.suggested_title,
        suggested_category=parsed.suggested_category,
        suggested_description=parsed.suggested_description,
        suggested_condition=parsed.suggested_condition,
        estimated_value_min_pkr=parsed.estimated_value_min_pkr,
        estimated_value_max_pkr=parsed.estimated_value_max_pkr,
        tags=parsed.tags,
        confidence=parsed.confidence,
        safety_flag=parsed.safety_flag,
        safety_reason=parsed.safety_reason,
        raw_response={"fallback_reason": note, **parsed.model_dump(mode="json")},
        latency_ms=latency_ms,
    )
    session.add(record)
    session.commit()
    session.refresh(record)
    return record


def _save_completed_analysis(
    session: Session,
    *,
    product_id: int,
    model_name: str,
    parsed: AIExtractionOutput,
    latency_ms: int,
) -> AIAnalysis:
    analysis = AIAnalysis(
        product_id=product_id,
        model_name=model_name,
        status=AIAnalysisStatus.completed,
        suggested_title=parsed.suggested_title,
        suggested_category=parsed.suggested_category,
        suggested_description=parsed.suggested_description,
        suggested_condition=parsed.suggested_condition,
        estimated_value_min_pkr=parsed.estimated_value_min_pkr,
        estimated_value_max_pkr=parsed.estimated_value_max_pkr,
        tags=parsed.tags,
        confidence=parsed.confidence,
        safety_flag=parsed.safety_flag,
        safety_reason=parsed.safety_reason,
        raw_response=parsed.model_dump(mode="json"),
        latency_ms=latency_ms,
    )
    session.add(analysis)
    session.commit()
    session.refresh(analysis)
    return analysis


def analyze_product_image(
    session: Session, product: Product, *, notes: str | None = None
) -> AIAnalysis:
    """Analyze a draft listing image via OpenAI Vision with Pydantic validation."""
    assert product.product_id is not None
    settings = get_settings()
    valid_categories = [c.name for c in crud.list_categories(session)]
    started = time.perf_counter()

    if not settings.openai_api_key:
        fallback = build_fallback_extraction(
            title_hint=product.name,
            notes=notes or product.description,
            valid_categories=valid_categories,
            base_value_pkr=int(
                product.estimated_value_pkr or product.unit_price or 5000
            ),
        )
        return _save_fallback_analysis(
            session,
            product_id=product.product_id,
            model_name=settings.openai_vision_model,
            parsed=fallback,
            latency_ms=0,
            note="OPENAI_API_KEY not configured; deterministic fallback active.",
        )

    messages = _build_vision_messages(
        category_names=valid_categories,
        notes=notes or product.description or product.name,
        image_data_url=_encode_local_image_data_url(product.image_url),
    )
    try:
        raw_text = _call_openai_vision(
            messages=messages,
            model=settings.openai_vision_model,
            api_key=settings.openai_api_key,
            timeout=settings.openai_timeout_seconds,
        )
        latency_ms = int((time.perf_counter() - started) * 1000)
        parsed = _parse_and_validate_extraction(raw_text, valid_categories)
    except Exception as exc:
        # WHY graceful fallback: External AI timeouts or schema errors keep the
        # listing draft intact so the owner can review fallback fields manually.
        latency_ms = int((time.perf_counter() - started) * 1000)
        logger.warning("OpenAI vision analysis failed: %s", exc)
        fallback = build_fallback_extraction(
            title_hint=product.name,
            notes=notes or product.description,
            valid_categories=valid_categories,
            base_value_pkr=int(
                product.estimated_value_pkr or product.unit_price or 5000
            ),
        )
        return _save_fallback_analysis(
            session,
            product_id=product.product_id,
            model_name=settings.openai_vision_model,
            parsed=fallback,
            latency_ms=latency_ms,
            note=str(exc)[:400],
        )

    return _save_completed_analysis(
        session,
        product_id=product.product_id,
        model_name=settings.openai_vision_model,
        parsed=parsed,
        latency_ms=latency_ms,
    )


def _tokenize(text: str | None) -> set[str]:
    if not text:
        return set()
    return {t for t in re.findall(r"[a-z0-9]{3,}", text.lower())}


def _deterministic_score(
    source: Product,
    candidate: Product,
    source_city: int | None,
    cand_city: int | None,
) -> tuple[int, str]:
    score = 35
    reasons: list[str] = []
    want_tokens = _tokenize(source.desired_exchange)
    cand_tokens = _tokenize(f"{candidate.name} {candidate.description or ''}")
    overlap = want_tokens & cand_tokens
    if overlap:
        score += min(35, 15 * len(overlap))
        reasons.append(f"matches desired swap ({', '.join(sorted(overlap)[:3])})")
    if source.category_id == candidate.category_id:
        score += 10
        reasons.append("same category")
    if source_city and cand_city and source_city == cand_city:
        score += 10
        reasons.append("same city for easy meetup")

    src_val = float(source.estimated_value_pkr or source.unit_price or 1)
    cand_val = float(candidate.estimated_value_pkr or candidate.unit_price or 1)
    ratio = min(src_val, cand_val) / max(src_val, cand_val, 1.0)
    score += int(round(ratio * 15))
    diff = int(abs(cand_val - src_val))
    if diff > 500:
        reasons.append(f"~Rs. {diff:,} value gap (cash top-up friendly)")
    else:
        reasons.append("closely matched PKR value")
    return min(99, max(10, score)), "; ".join(reasons).capitalize()


def _call_openai_matcher(
    *,
    source: Product,
    candidates: list[Product],
    model: str,
    api_key: str,
    timeout: float,
) -> list[AIMatchItem]:
    client = OpenAI(api_key=api_key, timeout=timeout)
    payload = {
        "source": {
            "product_id": source.product_id,
            "name": source.name,
            "value_pkr": float(source.estimated_value_pkr or source.unit_price),
            "desired_exchange": source.desired_exchange or "",
        },
        "candidates": [
            {
                "candidate_product_id": c.product_id,
                "name": c.name,
                "value_pkr": float(c.estimated_value_pkr or c.unit_price),
                "desired_exchange": c.desired_exchange or "",
            }
            for c in candidates
        ],
    }
    response_format: dict[str, Any] = {
        "type": "json_schema",
        "json_schema": {
            "name": "swap_point_match_batch",
            "strict": False,
            "schema": AIMatchBatchOutput.model_json_schema(),
        },
    }
    raw_messages: list[dict[str, Any]] = [
        {
            "role": "system",
            "content": (
                "Rank up to 5 compatible peer-to-peer barter matches for Swap "
                "Point. Score 0-100 based on desired_exchange fit and PKR value "
                "fairness. Return strict JSON matching the schema."
            ),
        },
        {"role": "user", "content": json.dumps(payload)},
    ]
    response = client.chat.completions.create(
        model=model,
        messages=cast(Any, raw_messages),
        response_format=cast(Any, response_format),
        max_tokens=500,
    )
    parsed = AIMatchBatchOutput.model_validate(
        json.loads(response.choices[0].message.content or "{}")
    )
    return parsed.matches


def recommend_exchange_matches(
    session: Session, source: Product, *, force_ai: bool = True
) -> list[AIMatchRecommendation]:
    """Generate and persist top 5 compatible swap matches from other owners."""
    assert source.product_id is not None
    all_active = crud_swap.list_marketplace_listings(
        session, listing_status=ListingStatus.active, limit=60
    )
    candidates = [
        item
        for item in all_active
        if item.product_id != source.product_id
        and item.owner_id is not None
        and item.owner_id != source.owner_id
    ]
    crud_swap.clear_match_recommendations(session, source.product_id)
    if not candidates:
        session.commit()
        return []

    settings = get_settings()
    ai_ranked: dict[int, AIMatchItem] = {}
    if force_ai and settings.openai_api_key:
        try:
            for item in _call_openai_matcher(
                source=source,
                candidates=candidates[:15],
                model=settings.openai_match_model,
                api_key=settings.openai_api_key,
                timeout=settings.openai_timeout_seconds,
            ):
                ai_ranked[item.candidate_product_id] = item
        except Exception as exc:
            logger.warning("OpenAI match ranking fallback triggered: %s", exc)

    shop_ids = [
        s for s in [source.shop_id, *[c.shop_id for c in candidates]] if s is not None
    ]
    shops_map = crud_swap.get_shops_map(session, shop_ids)
    source_shop: Shop | None = shops_map.get(source.shop_id) if source.shop_id else None
    scored: list[tuple[int, Product, str]] = []
    for cand in candidates:
        assert cand.product_id is not None
        if cand.product_id in ai_ranked:
            match = ai_ranked[cand.product_id]
            scored.append((match.match_score, cand, match.rationale))
        else:
            cand_shop = shops_map.get(cand.shop_id) if cand.shop_id else None
            s_val, rationale = _deterministic_score(
                source,
                cand,
                source_shop.city_id if source_shop else None,
                cand_shop.city_id if cand_shop else None,
            )
            scored.append((s_val, cand, rationale))

    scored.sort(key=lambda row: row[0], reverse=True)
    created: list[AIMatchRecommendation] = []
    src_price = Decimal(source.estimated_value_pkr or source.unit_price)
    for score_val, cand, rationale in scored[:5]:
        assert cand.product_id is not None
        cand_price = Decimal(cand.estimated_value_pkr or cand.unit_price)
        rec = AIMatchRecommendation(
            source_product_id=source.product_id,
            candidate_product_id=cand.product_id,
            match_score=score_val,
            value_gap_pkr=abs(cand_price - src_price),
            rationale=rationale,
            status=MatchStatus.suggested,
        )
        session.add(rec)
        created.append(rec)
    session.commit()
    for rec in created:
        session.refresh(rec)
    return created


def ensure_sample_image_exists(path_str: str) -> bool:
    return (BACKEND_DIR / path_str.lstrip("/")).is_file() or Path(path_str).is_file()
