"""Simple IoU/centroid tracking across frames to deduplicate repeated detections of the same
lesion, and aggregation into a procedure-level summary.

Not implemented yet — Day 3 differentiator work (see docs/PLAN.md, docs/RESEARCH.md for why this
layer — not detection alone — is the pitch's claimed contribution). Output shape must match
backend/app/schemas.py's ProcedureSummary.

Deliberately the simplest tracker that works (IoU/centroid, not ByteTrack/DeepSORT) per
docs/PLAN.md's "prefer B" decision principle — a working simple tracker beats an unfinished
sophisticated one.
"""

from dataclasses import dataclass


@dataclass
class TrackedRegion:
    track_id: str
    anatomical_region: str
    frame_ids: list[int]


def track_and_dedupe(per_frame_detections: list[list[dict]]) -> list[TrackedRegion]:
    """per_frame_detections[i] is the list of DetectedRegion dicts for frame i.

    Returns deduplicated tracks — the count of *distinct* suspicious regions, not raw detections.
    """
    raise NotImplementedError(
        "Tracking not yet implemented — see docs/PLAN.md Day 3 and docs/TASKS.md Track A."
    )


def to_procedure_summary(tracks: list[TrackedRegion]) -> dict:
    """Return a dict matching backend.app.schemas.ProcedureSummary's shape."""
    raise NotImplementedError("Depends on track_and_dedupe — see above.")
