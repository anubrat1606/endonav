"""System/model status — lets the UI show real, honest numbers (checkpoint present or not,
real held-out test metrics) instead of hardcoding them into the frontend. Metrics are the actual
numbers from the last training run (see models/README.md, docs/EVALUATION.md) — not recomputed
per-request, since training happens offline. If the model is retrained, update METRICS here
alongside those docs.
"""

from pathlib import Path

from fastapi import APIRouter

from app.schemas import ModelInfo, ModelMetrics

router = APIRouter()

REPO_ROOT = Path(__file__).resolve().parents[3]
CHECKPOINT_PATH = REPO_ROOT / "models" / "glenda_binary_yolov8n.pt"

METRICS = ModelMetrics(
    # GLENDA+ENID combined model, measured on the GLENDA-only test split (the benchmark tracked
    # throughout this project) — see models/README.md for the full comparison including the
    # combined-test-set numbers, which tell a more nuanced story than these four alone.
    precision=0.457,
    recall=0.297,
    map_50=0.244,
    map_50_95=0.105,
    test_images=45,
    test_instances=91,
)


@router.get("/model-info", response_model=ModelInfo)
async def model_info() -> ModelInfo:
    loaded = CHECKPOINT_PATH.exists()
    return ModelInfo(
        is_model_loaded=loaded,
        checkpoint_name=CHECKPOINT_PATH.name if loaded else None,
        metrics=METRICS if loaded else None,
    )
