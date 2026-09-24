"""IoU/centroid tracking across frames, to deduplicate repeated detections of the same lesion and
aggregate into a procedure-level summary.

Deliberately the simplest tracker that works (IoU/centroid, not ByteTrack/DeepSORT) per
docs/PLAN.md's "prefer the simpler thing that works" decision principle. This is the layer
docs/RESEARCH.md identifies as the actual differentiator — not detection itself.

Algorithm: greedy IoU matching between each frame's detections and the previous frame's live
tracks. A detection matches a track if IoU > IOU_MATCH_THRESHOLD; unmatched detections start new
tracks. A track "dies" after MAX_MISSED_FRAMES consecutive frames with no match (handles a lesion
temporarily leaving view). The output count of distinct tracks is the whole point: it answers "how
many different suspicious regions were actually seen," not "how many detections fired."
"""

from dataclasses import dataclass, field

IOU_MATCH_THRESHOLD = 0.3
MAX_MISSED_FRAMES = 5


def _iou(box_a: dict, box_b: dict) -> float:
    ax1, ay1, ax2, ay2 = box_a["x_min"], box_a["y_min"], box_a["x_max"], box_a["y_max"]
    bx1, by1, bx2, by2 = box_b["x_min"], box_b["y_min"], box_b["x_max"], box_b["y_max"]

    ix1, iy1 = max(ax1, bx1), max(ay1, by1)
    ix2, iy2 = min(ax2, bx2), min(ay2, by2)
    inter = max(0.0, ix2 - ix1) * max(0.0, iy2 - iy1)
    if inter == 0:
        return 0.0

    area_a = (ax2 - ax1) * (ay2 - ay1)
    area_b = (bx2 - bx1) * (by2 - by1)
    union = area_a + area_b - inter
    return inter / union if union > 0 else 0.0


@dataclass
class Track:
    track_id: str
    last_bbox: dict
    frame_ids: list[int] = field(default_factory=list)
    max_confidence: float = 0.0
    anatomical_region: str = "unknown"
    missed_frames: int = 0
    # The frame/bbox where this track's confidence peaked — used to render a representative
    # preview image (see inference/procedure_summary.py), so the UI can show what was actually
    # seen rather than just a bare count.
    best_frame_idx: int = 0
    best_bbox: dict = field(default_factory=dict)

    @property
    def distinct(self) -> bool:
        return True  # every surviving Track is by definition one distinct observed region


def track_and_dedupe(per_frame_detections: list[list[dict]]) -> list[Track]:
    """per_frame_detections[i] is the list of DetectedRegion-shaped dicts for frame i (bbox,
    confidence, anatomical_region, ...), in temporal order.

    Returns the list of distinct tracks — this count, not sum(len(frame) for frame in
    per_frame_detections), is "how many suspicious regions were actually observed."
    """
    live_tracks: list[Track] = []
    finished_tracks: list[Track] = []
    next_id = 0

    for frame_idx, detections in enumerate(per_frame_detections):
        unmatched_detections = list(detections)
        matched_track_ids = set()

        # Greedy matching: for each live track, take the best-IoU unmatched detection above
        # threshold. Good enough for a small number of boxes per frame; not Hungarian-optimal,
        # deliberately — see module docstring on "prefer the simpler thing that works."
        for track in live_tracks:
            best_iou, best_det = 0.0, None
            for det in unmatched_detections:
                iou = _iou(track.last_bbox, det["bbox"])
                if iou > best_iou:
                    best_iou, best_det = iou, det

            if best_det is not None and best_iou >= IOU_MATCH_THRESHOLD:
                track.last_bbox = best_det["bbox"]
                track.frame_ids.append(frame_idx)
                if best_det["confidence"] >= track.max_confidence:
                    track.max_confidence = best_det["confidence"]
                    track.best_frame_idx = frame_idx
                    track.best_bbox = best_det["bbox"]
                track.missed_frames = 0
                unmatched_detections.remove(best_det)
                matched_track_ids.add(id(track))
            else:
                track.missed_frames += 1

        for det in unmatched_detections:
            live_tracks.append(
                Track(
                    track_id=f"track_{next_id}",
                    last_bbox=det["bbox"],
                    frame_ids=[frame_idx],
                    max_confidence=det["confidence"],
                    anatomical_region=det.get("anatomical_region", "unknown"),
                    best_frame_idx=frame_idx,
                    best_bbox=det["bbox"],
                )
            )
            next_id += 1

        still_live = []
        for track in live_tracks:
            if track.missed_frames > MAX_MISSED_FRAMES:
                finished_tracks.append(track)
            else:
                still_live.append(track)
        live_tracks = still_live

    return finished_tracks + live_tracks


def to_procedure_summary(tracks: list[Track], second_look_threshold: float = 0.5) -> dict:
    """Return a dict matching backend.app.schemas.ProcedureSummary's shape."""
    counts_by_region: dict[str, int] = {}
    for track in tracks:
        counts_by_region[track.anatomical_region] = (
            counts_by_region.get(track.anatomical_region, 0) + 1
        )

    return {
        "procedure_map": [
            {"anatomical_region": region, "distinct_region_count": count}
            for region, count in counts_by_region.items()
        ],
        "second_look_count": sum(1 for t in tracks if t.max_confidence >= second_look_threshold),
        "is_demo_data": False,
        "disclaimer": (
            "AI output is an experimental assistive result and does not constitute a diagnosis."
        ),
    }
