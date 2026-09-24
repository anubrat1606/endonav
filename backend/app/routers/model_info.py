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
    precision=0.382,
    recall=0.279,
    map_50=0.222,
    map_50_95=0.090,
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
