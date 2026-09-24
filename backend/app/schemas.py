"""API contract for inference results.

This is the source of truth for the /predict response shape (see docs/ARCHITECTURE.md).
Track A (ML) should return exactly this shape from inference/predict.py so Track B (backend)
can pass it through with minimal glue. If the shape needs to change, update it here first and
say so in the PR — both tracks depend on this file staying accurate.
"""

from enum import Enum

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
