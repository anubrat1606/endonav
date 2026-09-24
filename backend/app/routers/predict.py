"""Prediction endpoint.

Real inference lives in inference/predict.py, which needs torch/ultralytics — deliberately NOT
added to backend/requirements.txt (keeps the backend's own venv/CI fast and dependency-light).
Instead this shells out to the training venv's interpreter when a real checkpoint is present.

If the checkpoint or the training venv isn't available (e.g. a fresh clone, or CI, where
models/*.pt is gitignored — see models/README.md), this falls back to a clearly-labeled demo
response instead of erroring, per docs/PLAN.md "Demo vs. real output": the frontend's DEMO DATA
badge exists specifically to make this fallback visible rather than deceptive.
"""

import json
import logging
import subprocess
import tempfile
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, UploadFile

from app.schemas import AnatomicalRegion, BoundingBox, DetectedRegion, PredictionResult

router = APIRouter()
logger = logging.getLogger(__name__)

REPO_ROOT = Path(__file__).resolve().parents[3]
CHECKPOINT_PATH = REPO_ROOT / "models" / "glenda_binary_yolov8n.pt"
TRAINING_VENV_PYTHON = REPO_ROOT / "training" / ".venv" / "bin" / "python3"


def _demo_response() -> PredictionResult:
    return PredictionResult(
        regions=[
            DetectedRegion(
                id=str(uuid4()),
                bbox=BoundingBox(x_min=0.30, y_min=0.25, x_max=0.55, y_max=0.48),
                confidence=0.87,
                anatomical_region=AnatomicalRegion.PERITONEUM,
                second_look_flag=True,
            ),
        ],
        is_demo_data=True,
    )


def _run_real_inference(image_path: Path) -> PredictionResult | None:
    if not (CHECKPOINT_PATH.exists() and TRAINING_VENV_PYTHON.exists()):
        return None

    try:
        proc = subprocess.run(
            [
                str(TRAINING_VENV_PYTHON),
                "-m",
                "inference.predict",
                str(image_path),
                "--checkpoint",
                str(CHECKPOINT_PATH),
                "--json",
            ],
            cwd=REPO_ROOT,
            capture_output=True,
            text=True,
            timeout=60,
            check=True,
        )
        return PredictionResult(**json.loads(proc.stdout))
    except (subprocess.CalledProcessError, subprocess.TimeoutExpired, json.JSONDecodeError) as e:
        logger.warning("Real inference failed, falling back to demo response: %s", e)
        return None


@router.post("/predict", response_model=PredictionResult)
async def predict(image: UploadFile) -> PredictionResult:
    suffix = Path(image.filename or "upload.jpg").suffix or ".jpg"
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=True) as tmp:
        tmp.write(await image.read())
        tmp.flush()
        result = _run_real_inference(Path(tmp.name))

    return result if result is not None else _demo_response()
