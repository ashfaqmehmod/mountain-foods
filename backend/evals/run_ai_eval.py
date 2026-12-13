"""Runnable 24-case AI evaluation suite for Swap Point (Milestone C1).

Runs 14 multimodal/product-understanding cases and 10 exchange-matching cases,
validates every response against the production Pydantic schemas, computes
honest accuracy & latency metrics, and writes latest_report.json +
LATEST_RESULTS.md without fabricating live LLM numbers when OPENAI_API_KEY
is unset.
"""

from __future__ import annotations

import argparse
import json
import sys
import time
from decimal import Decimal
from pathlib import Path
from typing import Any

BACKEND_DIR = Path(__file__).resolve().parents[1]
SRC_DIR = BACKEND_DIR / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from my_store_api.config import get_settings  # noqa: E402
from my_store_api.models import Product, ProductCondition  # noqa: E402
from my_store_api.services.ai_service import (  # noqa: E402
    AIExtractionOutput,
    AIMatchBatchOutput,
    AIMatchItem,
    _build_vision_messages,
    _call_openai_matcher,
    _call_openai_vision,
    _deterministic_score,
    _encode_local_image_data_url,
    _parse_and_validate_extraction,
    build_fallback_extraction,
)

DATASET_PATH = Path(__file__).resolve().parent / "dataset.json"
REPORT_JSON_PATH = Path(__file__).resolve().parent / "latest_report.json"
REPORT_MD_PATH = Path(__file__).resolve().parent / "LATEST_RESULTS.md"


def _make_dummy_product(data: dict[str, Any]) -> Product:
    return Product(
        product_id=int(data["product_id"]),
        sku=f"EVAL-{data['product_id']}",
        name=str(data["name"]),
        description=str(data.get("description") or ""),
        category_id=int(data["category_id"]),
        unit_price=Decimal(str(data["value_pkr"])),
        estimated_value_pkr=Decimal(str(data["value_pkr"])),
        condition=ProductCondition.good,
        stock_quantity=1,
        desired_exchange=str(data.get("desired_exchange") or ""),
    )


def _eval_vision_case(
    case: dict[str, Any],
    *,
    valid_categories: list[str],
    live_mode: bool,
    api_key: str,
    model: str,
    timeout: float,
) -> dict[str, Any]:
    started = time.perf_counter()
    schema_valid = False
    parsed: AIExtractionOutput | None = None
    error_text = ""

    try:
        if live_mode:
            data_url = _encode_local_image_data_url(case.get("image_path"))
            msgs = _build_vision_messages(
                category_names=valid_categories,
                notes=f"{case['title_hint']}. {case['notes']}",
                image_data_url=data_url,
            )
            raw = _call_openai_vision(
                messages=msgs, model=model, api_key=api_key, timeout=timeout
            )
            parsed = _parse_and_validate_extraction(raw, valid_categories)
        else:
            parsed = build_fallback_extraction(
                title_hint=case["title_hint"],
                notes=case["notes"],
                valid_categories=valid_categories,
                base_value_pkr=int(case["base_value_pkr"]),
            )
        schema_valid = True
    except Exception as exc:
        error_text = str(exc)[:200]

    latency_ms = int((time.perf_counter() - started) * 1000)
    expected_cat = case.get("expected_category")
    expected_safety = bool(case["expected_safety_flag"])

    category_ok = (
        True
        if expected_cat is None
        else (
            parsed is not None
            and parsed.suggested_category.strip().lower()
            == expected_cat.strip().lower()
        )
    )
    safety_ok = parsed is not None and parsed.safety_flag == expected_safety
    passed = schema_valid and category_ok and safety_ok

    return {
        "id": case["id"],
        "label": case["label"],
        "passed": passed,
        "schema_valid": schema_valid,
        "category_ok": category_ok,
        "safety_ok": safety_ok,
        "predicted_category": parsed.suggested_category if parsed else None,
        "expected_category": expected_cat,
        "predicted_safety_flag": parsed.safety_flag if parsed else None,
        "expected_safety_flag": expected_safety,
        "latency_ms": latency_ms,
        "error": error_text or None,
    }


def _eval_matching_case(
    case: dict[str, Any],
    *,
    live_mode: bool,
    api_key: str,
    model: str,
    timeout: float,
) -> dict[str, Any]:
    started = time.perf_counter()
    source = _make_dummy_product(case["source"])
    source_city = int(case["source"]["city_id"])
    cand_pairs = [
        (_make_dummy_product(c), int(c["city_id"])) for c in case["candidates"]
    ]
    schema_valid = False
    items: list[AIMatchItem] = []
    error_text = ""

    try:
        if live_mode:
            items = _call_openai_matcher(
                source=source,
                candidates=[c for c, _ in cand_pairs],
                model=model,
                api_key=api_key,
                timeout=timeout,
            )
            AIMatchBatchOutput(matches=items)
        else:
            for cand, cand_city in cand_pairs:
                assert cand.product_id is not None
                score_val, rationale = _deterministic_score(
                    source, cand, source_city, cand_city
                )
                items.append(
                    AIMatchItem(
                        candidate_product_id=cand.product_id,
                        match_score=score_val,
                        rationale=rationale,
                    )
                )
            AIMatchBatchOutput(matches=items)
        schema_valid = len(items) > 0
    except Exception as exc:
        error_text = str(exc)[:200]

    latency_ms = int((time.perf_counter() - started) * 1000)
    ranked = sorted(items, key=lambda m: m.match_score, reverse=True)
    top_id = ranked[0].candidate_product_id if ranked else None
    top_score = ranked[0].match_score if ranked else 0
    top1_ok = top_id == int(case["expected_top_candidate_id"])
    score_ok = top_score >= int(case["expected_min_score"])
    passed = schema_valid and top1_ok and score_ok

    return {
        "id": case["id"],
        "label": case["label"],
        "passed": passed,
        "schema_valid": schema_valid,
        "top1_ok": top1_ok,
        "score_ok": score_ok,
        "predicted_top_candidate_id": top_id,
        "expected_top_candidate_id": int(case["expected_top_candidate_id"]),
        "predicted_top_score": top_score,
        "latency_ms": latency_ms,
        "error": error_text or None,
    }


def _render_markdown(report: dict[str, Any]) -> str:
    s = report["summary"]
    total_text = f"{s['total_cases']} ({s['vision_cases']}V + {s['matching_cases']}M)"
    pass_text = f"{s['overall_passed']}/{s['total_cases']}"
    pass_pct = f"{s['overall_pass_rate'] * 100:.1f}%"
    lines = [
        "# Swap Point — 24-Case AI Evaluation Results",
        "",
        f"- **Execution Mode:** `{report['mode']}` (Model: `{report['model']}`)",
        f"- **Total Cases Executed:** {total_text}",
        f"- **Overall Pass Rate:** {pass_text} ({pass_pct})",
        f"- **Vision Schema Validity:** {s['vision_schema_valid_rate'] * 100:.1f}%",
        f"- **Vision Category Accuracy:** {s['vision_category_accuracy'] * 100:.1f}%",
        f"- **Vision Safety Flag Accuracy:** {s['vision_safety_accuracy'] * 100:.1f}%",
        f"- **Matching Schema Validity:** {s['matching_schema_valid_rate'] * 100:.1f}%",
        f"- **Matching Top-1 Accuracy:** {s['matching_top1_accuracy'] * 100:.1f}%",
        "",
        "## Vision & Product Understanding Cases (14)",
        "",
        "| ID | Case | Category Pred -> Exp | Safety Pred -> Exp | Passed |",
        "|---|---|---|---|---|",
    ]
    for row in report["vision_results"]:
        exp_cat = row["expected_category"] or "N/A (safety)"
        cat_col = f"{row['predicted_category']} -> {exp_cat}"
        saf_col = f"{row['predicted_safety_flag']} -> {row['expected_safety_flag']}"
        status_col = "PASS" if row["passed"] else "FAIL"
        lines.append(
            f"| {row['id']} | {row['label']} | {cat_col} | {saf_col} | {status_col} |"
        )
    lines.extend(
        [
            "",
            "## Exchange Compatibility Matching Cases (10)",
            "",
            "| ID | Case | Top Candidate Pred -> Exp | Top Score | Passed |",
            "|---|---|---|---|---|",
        ]
    )
    for row in report["matching_results"]:
        top_col = (
            f"{row['predicted_top_candidate_id']} -> "
            f"{row['expected_top_candidate_id']}"
        )
        status_col = "PASS" if row["passed"] else "FAIL"
        lines.append(
            f"| {row['id']} | {row['label']} | {top_col} "
            f"| {row['predicted_top_score']} | {status_col} |"
        )
    return "\n".join(lines) + "\n"


def run_evaluation(
    *, mode: str = "auto", write_artifacts: bool = True
) -> dict[str, Any]:
    dataset = json.loads(DATASET_PATH.read_text(encoding="utf-8"))
    settings = get_settings()
    has_key = bool(settings.openai_api_key.strip())
    if mode == "live" and not has_key:
        raise RuntimeError(
            "OPENAI_API_KEY is not configured in backend/.env for live mode."
        )

    live_mode = mode == "live" or (mode == "auto" and has_key)
    resolved_mode = "live_openai" if live_mode else "deterministic_fallback"
    valid_categories: list[str] = dataset["valid_categories"]

    vision_results = [
        _eval_vision_case(
            case,
            valid_categories=valid_categories,
            live_mode=live_mode,
            api_key=settings.openai_api_key,
            model=settings.openai_vision_model,
            timeout=settings.openai_timeout_seconds,
        )
        for case in dataset["vision_cases"]
    ]
    matching_results = [
        _eval_matching_case(
            case,
            live_mode=live_mode,
            api_key=settings.openai_api_key,
            model=settings.openai_match_model,
            timeout=settings.openai_timeout_seconds,
        )
        for case in dataset["matching_cases"]
    ]

    v_total = len(vision_results)
    m_total = len(matching_results)
    cat_cases = [r for r in vision_results if r["expected_category"] is not None]
    total_cases = v_total + m_total
    overall_passed = sum(1 for r in vision_results if r["passed"]) + sum(
        1 for r in matching_results if r["passed"]
    )

    report: dict[str, Any] = {
        "project": "Swap Point",
        "mode": resolved_mode,
        "model": settings.openai_vision_model
        if live_mode
        else "deterministic-fallback-v1",
        "summary": {
            "total_cases": total_cases,
            "vision_cases": v_total,
            "matching_cases": m_total,
            "overall_passed": overall_passed,
            "overall_pass_rate": round(overall_passed / max(1, total_cases), 4),
            "vision_schema_valid_rate": round(
                sum(1 for r in vision_results if r["schema_valid"]) / max(1, v_total), 4
            ),
            "vision_category_accuracy": round(
                sum(1 for r in cat_cases if r["category_ok"]) / max(1, len(cat_cases)),
                4,
            ),
            "vision_safety_accuracy": round(
                sum(1 for r in vision_results if r["safety_ok"]) / max(1, v_total), 4
            ),
            "matching_schema_valid_rate": round(
                sum(1 for r in matching_results if r["schema_valid"]) / max(1, m_total),
                4,
            ),
            "matching_top1_accuracy": round(
                sum(1 for r in matching_results if r["top1_ok"]) / max(1, m_total), 4
            ),
        },
        "vision_results": vision_results,
        "matching_results": matching_results,
    }

    if write_artifacts:
        REPORT_JSON_PATH.write_text(json.dumps(report, indent=2), encoding="utf-8")
        REPORT_MD_PATH.write_text(_render_markdown(report), encoding="utf-8")

    return report


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Run Swap Point 24-case AI evaluation suite."
    )
    parser.add_argument(
        "--mode",
        choices=("auto", "live", "deterministic"),
        default="auto",
        help="Execution mode (auto uses OpenAI when OPENAI_API_KEY is present).",
    )
    args = parser.parse_args()
    report = run_evaluation(mode=args.mode, write_artifacts=True)
    summary = report["summary"]
    print(
        f"Swap Point AI Eval [{report['mode']}]: "
        f"{summary['overall_passed']}/{summary['total_cases']} passed "
        f"(Vision Cat {summary['vision_category_accuracy'] * 100:.1f}%, "
        f"Safety {summary['vision_safety_accuracy'] * 100:.1f}%, "
        f"Match Top-1 {summary['matching_top1_accuracy'] * 100:.1f}%)"
    )


if __name__ == "__main__":
    main()
