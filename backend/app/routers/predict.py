"""Prediction endpoint.

Proxies to inference/server.py — a persistent process (in the training venv, which has
torch/ultralytics; kept OUT of backend/requirements.txt to keep this service's own venv/CI fast)
that keeps the model warm in memory. Earlier this shelled out to a fresh subprocess per request,
which reloads torch + the checkpoint every call (~3.5s measured) — far too slow for the live
frame-by-frame video use case. Proxying to an already-running server cuts that to the low tens of
milliseconds once warm.

If the inference server isn't reachable at all, or reports no checkpoint loaded (503), this falls
back to a clearly-labeled demo response instead of erroring, per docs/PLAN.md "Demo vs. real
output": the frontend's DEMO DATA badge exists specifically to make this fallback visible rather
than deceptive.

**Important distinction, added after a teammate's PR review found this conflated:** a genuinely
bad/corrupt upload (inference/server.py returns 422 for that) is NOT the same situation as "the
server is unavailable" and must NOT silently become a demo result — that would show the user a
fake-but-labeled detection instead of telling them their file was the problem. Only
connection-level failures and 503 (not ready) fall back to demo; a 422 propagates as a real error.
"""

import logging
import os
from uuid import uuid4

import httpx
from fastapi import APIRouter, HTTPException, UploadFile

from app.limits import MAX_IMAGE_BYTES
from app.schemas import AnatomicalRegion, BoundingBox, DetectedRegion, PredictionResult

router = APIRouter()
logger = logging.getLogger(__name__)

INFERENCE_SERVER_URL = os.environ.get("INFERENCE_SERVER_URL", "http://localhost:8001")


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


async def _run_real_inference(filename: str, content: bytes) -> PredictionResult | None:
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.post(
                f"{INFERENCE_SERVER_URL}/infer",
                files={"image": (filename, content)},
            )
    except httpx.TransportError as e:
        # Server process isn't up / unreachable — a real "no model available" situation.
        logger.warning("Inference server unreachable, falling back to demo response: %s", e)
        return None

    if response.status_code == 503:
        # No checkpoint loaded — also a real "no model available" situation, not this input's fault.
        logger.warning("Inference server has no checkpoint loaded, falling back to demo response")
        return None

    if response.status_code >= 400:
        # The server IS up and processed the request — it rejected THIS input specifically (e.g.
        # 422 for an undecodable file, see inference/server.py). Surface that to the caller rather
        # than masking it as demo data, which would misleadingly look like a real prediction.
        try:
            detail = response.json().get("detail", response.text)
        except ValueError:
            detail = response.text
        raise HTTPException(response.status_code, str(detail))

    try:
        return PredictionResult(**response.json())
    except ValueError as e:
        logger.warning("Inference server returned an unparseable response, falling back: %s", e)
        return None


@router.post("/predict", response_model=PredictionResult)
async def predict(image: UploadFile) -> PredictionResult:
    content = await image.read()
    if len(content) > MAX_IMAGE_BYTES:
        raise HTTPException(
            413,
            f"Image too large ({len(content) / 1e6:.1f}MB) — "
            f"limit is {MAX_IMAGE_BYTES / 1e6:.0f}MB",
        )

    result = await _run_real_inference(image.filename or "upload.jpg", content)
    return result if result is not None else _demo_response()
