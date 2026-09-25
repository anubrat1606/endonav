"""API contract for inference results.

This is the source of truth for the /predict response shape (see docs/ARCHITECTURE.md).
Track A (ML) should return exactly this shape from inference/predict.py so Track B (backend)
can pass it through with minimal glue. If the shape needs to change, update it here first and
say so in the PR — both tracks depend on this file staying accurate.
"""

from enum import Enum
from typing import Literal

from pydantic import BaseModel, Field


class AnatomicalRegion(str, Enum):
    PERITONEUM = "peritoneum"
    OVARY_LEFT = "left_ovary"
    OVARY_RIGHT = "right_ovary"
    UTERUS = "uterus"
    UNKNOWN = "unknown"


class BoundingBox(BaseModel):
    x_min: float = Field(..., ge=0, le=1, description="Normalized [0,1] image coordinates")
    y_min: float = Field(..., ge=0, le=1)
    x_max: float = Field(..., ge=0, le=1)
    y_max: float = Field(..., ge=0, le=1)


class DetectedRegion(BaseModel):
    id: str
    bbox: BoundingBox
    confidence: float = Field(..., ge=0, le=1)
    anatomical_region: AnatomicalRegion = AnatomicalRegion.UNKNOWN
    second_look_flag: bool = False


class PredictionResult(BaseModel):
    regions: list[DetectedRegion]
    is_demo_data: bool = Field(
        ..., description="True until this is backed by a real model inference call"
    )
    disclaimer: str = (
        "AI output is an experimental assistive result and does not constitute a diagnosis."
    )


class ProcedureMapEntry(BaseModel):
    anatomical_region: AnatomicalRegion
    distinct_region_count: int = Field(..., ge=0)


class TrackedRegionPreview(BaseModel):
    """Visual evidence for one distinct tracked region — lets the UI show the user what was
    actually seen and where, instead of just a bare count. See inference/tracking.py: the
    frame/bbox come from whichever frame had this track's highest-confidence detection."""

    track_id: str
    anatomical_region: AnatomicalRegion = AnatomicalRegion.UNKNOWN
    confidence: float = Field(..., ge=0, le=1)
    second_look_flag: bool = False
    frame_data_url: str = Field(..., description="data:image/jpeg;base64,... of the best frame")
    bbox: BoundingBox


class ProcedureSummary(BaseModel):
    procedure_map: list[ProcedureMapEntry]
    second_look_count: int = Field(..., ge=0)
    tracked_regions: list[TrackedRegionPreview] = Field(
        default_factory=list,
        description="One preview per distinct track, for visual grounding of the counts above",
    )
    is_demo_data: bool
    disclaimer: str = (
        "AI output is an experimental assistive result and does not constitute a diagnosis."
    )


class ModelMetrics(BaseModel):
    """Real held-out test-split numbers — see models/README.md and docs/EVALUATION.md, the
    source of truth. Update both together if the model is retrained."""

    precision: float
    recall: float
    map_50: float
    map_50_95: float
    test_images: int
    test_instances: int


class ModelInfo(BaseModel):
    is_model_loaded: bool = Field(
        ..., description="False when no checkpoint is present — endpoints fall back to demo data"
    )
    checkpoint_name: str | None = None
    task: str = "binary (lesion / no-lesion)"
    dataset: str = "GLENDA v1.5 + ENID v1.0 combined"
    train_images: int = 405
    val_images: int = 54
    test_images: int = 74
    metrics: ModelMetrics | None = None


# --- Case workflow (see docs/CASE_WORKFLOW.md for the human-in-the-loop design this enforces) ---
# AI never talks to a patient directly: a finding is always AI-suggested, doctor-reviewed, and
# only a doctor-verified finding can ever produce a patient report. This is not a UI nicety - the
# API shape enforces it (POST /report refuses unless every finding is confirmed/edited/rejected).


AnalysisSource = Literal["analyze", "procedure-map", "live"]
"""Which analysis surface handed a run to surgeon review (POST /cases/from-analysis)."""


class ReviewDecision(str, Enum):
    CONFIRM = "confirm"
    EDIT = "edit"
    REJECT = "reject"


class CaseCreate(BaseModel):
    case_label: str = Field(..., min_length=1, max_length=100, description='e.g. "ENDO-002"')
    patient_label: str = Field(
        ..., min_length=1, max_length=100, description='De-identified label, e.g. "P-1024"'
    )
    procedure: str = Field(..., min_length=1, max_length=200)
    procedure_date: str = Field(..., description="ISO date, e.g. 2026-09-25")


class Finding(BaseModel):
    id: str
    case_id: str
    created_at: str
    ai_confidence: float
    ai_bbox: BoundingBox
    ai_anatomical_region: AnatomicalRegion
    ai_second_look_flag: bool
    ai_is_demo_data: bool = Field(
        False, description="True if no trained checkpoint was loaded when this was created"
    )
    frame_data_url: str | None = None
    review_status: str = Field(..., description="pending | confirm | edit | reject")
    final_label: str | None = None
    final_location: str | None = None
    doctor_note: str | None = None
    reviewed_at: str | None = None


class Case(BaseModel):
    id: str
    case_label: str
    patient_label: str
    procedure: str
    procedure_date: str
    created_at: str
    report_sent_at: str | None = None
    followup_next_step: str | None = None
    followup_due_date: str | None = None
    followup_status: str = "none"
    pending_review_count: int = Field(
        0, description="Findings still awaiting a surgeon's decision (populated on GET /cases)"
    )


class CaseDetail(Case):
    findings: list[Finding] = Field(default_factory=list)


class FindingReviewRequest(BaseModel):
    decision: ReviewDecision
    final_label: str | None = Field(
        None, description="Required for confirm/edit — the doctor's stated finding"
    )
    final_location: str | None = None
    doctor_note: str | None = None


class FollowUpUpdate(BaseModel):
    next_step: str | None = None
    due_date: str | None = None
    status: str = Field("pending", description="pending | completed")


class SendReportResult(BaseModel):
    case_id: str
    sent_at: str
    simulated: bool = Field(
        True,
        description=(
            "Always true — no real WhatsApp/SMS integration exists. See docs/CASE_WORKFLOW.md."
        ),
    )
    message_preview: str
    pdf_url: str
