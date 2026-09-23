"""Prediction endpoint.

STUB: returns clearly-labeled demo data (is_demo_data=True) until Track A's inference/predict.py
exists and is wired in here. Do not remove the is_demo_data flag or the disclaimer — the frontend
relies on it to show a DEMO DATA badge (see docs/PLAN.md "Demo vs. real output").
"""

from uuid import uuid4

from fastapi import APIRouter, UploadFile

from app.schemas import AnatomicalRegion, BoundingBox, DetectedRegion, PredictionResult

router = APIRouter()


@router.post("/predict", response_model=PredictionResult)
async def predict(image: UploadFile) -> PredictionResult:
    # TODO(Track A/B integration): replace with a real call into inference/predict.py
    # once the baseline model exists (see docs/PLAN.md Day 1-2).
    await image.read()  # consume the upload; not yet used by the stub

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
