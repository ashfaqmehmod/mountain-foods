import json
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from evals.run_ai_eval import DATASET_PATH, run_evaluation  # noqa: E402


def test_ai_eval_dataset_has_at_least_24_cases_and_runs_cleanly() -> None:
    dataset = json.loads(Path(DATASET_PATH).read_text(encoding="utf-8"))
    vision_cases = dataset["vision_cases"]
    matching_cases = dataset["matching_cases"]

    assert len(vision_cases) == 14
    assert len(matching_cases) == 10
    assert len(vision_cases) + len(matching_cases) >= 24

    report = run_evaluation(mode="deterministic", write_artifacts=False)
    summary = report["summary"]
    assert report["mode"] == "deterministic_fallback"
    assert summary["total_cases"] == 24
    assert summary["vision_schema_valid_rate"] == 1.0
    assert summary["matching_schema_valid_rate"] == 1.0
    assert summary["vision_safety_accuracy"] == 1.0
    assert summary["matching_top1_accuracy"] >= 0.9
