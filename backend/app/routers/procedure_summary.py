"""Procedure-level video analysis endpoint — the Day 3 differentiator (see docs/RESEARCH.md for
why tracking/mapping, not detection alone, is the pitch).

Same pattern as predict.py: shells out to the training venv (torch/ultralytics live there, kept
out of backend/requirements.txt to keep this service's own CI/install fast), falls back to a
clearly-labeled demo response when no checkpoint exists.

**Same real/demo distinction predict.py makes:** a genuinely bad/corrupt upload (the subprocess
exits 2 — see inference/procedure_summary.py's ValueError handling) is NOT the same situation as
"no checkpoint available" and must NOT silently become a demo result. Only missing
checkpoint/venv, a timeout, or an unparseable response fall back to demo; a bad-input exit
propagates as a real 422.
"""

import json
import logging
import subprocess
import tempfile
from pathlib import Path

from fastapi import APIRouter, HTTPException, UploadFile

from app.limits import MAX_VIDEO_BYTES
from app.schemas import AnatomicalRegion, ProcedureMapEntry, ProcedureSummary

router = APIRouter()
logger = logging.getLogger(__name__)

REPO_ROOT = Path(__file__).resolve().parents[3]
CHECKPOINT_PATH = REPO_ROOT / "models" / "glenda_binary_yolov8n.pt"
TRAINING_VENV_PYTHON = REPO_ROOT / "training" / ".venv" / "bin" / "python3"


def _demo_response() -> ProcedureSummary:
    return ProcedureSummary(
        procedure_map=[
            ProcedureMapEntry(
                anatomical_region=AnatomicalRegion.PERITONEUM, distinct_region_count=3
            ),
            ProcedureMapEntry(
                anatomical_region=AnatomicalRegion.OVARY_LEFT, distinct_region_count=1
            ),
            ProcedureMapEntry(
                anatomical_region=AnatomicalRegion.OVARY_RIGHT, distinct_region_count=0
            ),
            ProcedureMapEntry(
                anatomical_region=AnatomicalRegion.UTERUS, distinct_region_count=1
            ),
        ],
        second_look_count=2,
        is_demo_data=True,
    )


def _run_real_analysis(video_path: Path) -> ProcedureSummary | None:
    if not (CHECKPOINT_PATH.exists() and TRAINING_VENV_PYTHON.exists()):
        return None

    try:
        proc = subprocess.run(
            [
                str(TRAINING_VENV_PYTHON),
                "-m",
                "inference.procedure_summary",
                str(video_path),
                "--checkpoint",
                str(CHECKPOINT_PATH),
                "--json",
            ],
            cwd=REPO_ROOT,
            capture_output=True,
            text=True,
            timeout=300,  # a short clip at a few fps can still mean dozens of frames to run
            check=True,
        )
        return ProcedureSummary(**json.loads(proc.stdout))
    except subprocess.CalledProcessError as e:
        if e.returncode == 2:
            # Bad/corrupt input, not an infra problem — surface it instead of masking it as a
            # labeled-but-fake demo result (that would tell the user their upload worked).
            raise HTTPException(422, f"Could not process video: {e.stderr.strip()}") from e
        logger.warning("Real video analysis failed, falling back to demo response: %s", e.stderr)
        return None
    except (subprocess.TimeoutExpired, json.JSONDecodeError) as e:
        logger.warning("Real video analysis failed, falling back to demo response: %s", e)
        return None


@router.post("/procedure-summary", response_model=ProcedureSummary)
async def analyze_procedure(video: UploadFile) -> ProcedureSummary:
    content = await video.read()
    if len(content) > MAX_VIDEO_BYTES:
        raise HTTPException(
            413,
            f"Clip too large ({len(content) / 1e6:.1f}MB) — "
            f"limit is {MAX_VIDEO_BYTES / 1e6:.0f}MB",
        )

    suffix = Path(video.filename or "clip.mp4").suffix or ".mp4"
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=True) as tmp:
        tmp.write(content)
        tmp.flush()
        result = _run_real_analysis(Path(tmp.name))

    return result if result is not None else _demo_response()
