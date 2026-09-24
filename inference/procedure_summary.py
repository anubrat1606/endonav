"""Orchestrates the Day 3 differentiator pipeline: video -> frames -> per-frame detection ->
tracking/dedup -> procedure-level summary. Thin CLI glue over video.py + predict.py + tracking.py
so the backend can invoke one subprocess (see backend/app/routers/procedure_summary.py) rather
than three, mirroring how inference/predict.py is shelled out to for the single-image endpoint.

Also attaches a representative preview image (best-confidence frame, with its real bbox) per
distinct track — see backend/app/schemas.py TrackedRegionPreview — so the UI can show what was
actually seen instead of just a bare count.

Usage:
    python inference/procedure_summary.py path/to/clip.mp4 --checkpoint models/glenda_binary_yolov8n.pt --json
"""

import argparse
import base64
import json
import sys
import tempfile
from pathlib import Path

from inference.predict import SECOND_LOOK_CONFIDENCE_THRESHOLD, predict
from inference.tracking import Track, to_procedure_summary, track_and_dedupe
from inference.video import extract_frames


def _frame_to_data_url(frame_path: Path) -> str:
    encoded = base64.b64encode(frame_path.read_bytes()).decode("ascii")
    return f"data:image/jpeg;base64,{encoded}"


def _build_tracked_region_previews(tracks: list[Track], frame_paths: list[Path]) -> list[dict]:
    previews = []
    for track in tracks:
        previews.append(
            {
                "track_id": track.track_id,
                "anatomical_region": track.anatomical_region,
                "confidence": track.max_confidence,
                "second_look_flag": track.max_confidence >= SECOND_LOOK_CONFIDENCE_THRESHOLD,
                "frame_data_url": _frame_to_data_url(frame_paths[track.best_frame_idx]),
                "bbox": track.best_bbox,
            }
        )
    return previews


def analyze_video(video_path: Path, checkpoint: str, fps: float = 2.0) -> dict:
    with tempfile.TemporaryDirectory() as tmp_dir:
        frame_paths = extract_frames(video_path, fps, Path(tmp_dir))
        if not frame_paths:
            raise ValueError(f"No frames extracted from {video_path}")

        per_frame_detections = [
            predict(frame_path, checkpoint)["regions"] for frame_path in frame_paths
        ]

        tracks = track_and_dedupe(per_frame_detections)
        summary = to_procedure_summary(tracks)
        # Built while frame_paths still exist on disk (tempdir cleans up on context exit).
        summary["tracked_regions"] = _build_tracked_region_previews(tracks, frame_paths)

    return summary


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("video_path", type=Path)
    parser.add_argument("--checkpoint", default="models/glenda_binary_yolov8n.pt")
    parser.add_argument("--fps", type=float, default=2.0)
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()

    try:
        result = analyze_video(args.video_path, args.checkpoint, args.fps)
    except ValueError as e:
        # Bad/corrupt input (e.g. extract_frames couldn't open the file) — exit code 2 lets the
        # caller (backend/app/routers/procedure_summary.py) tell this apart from an
        # infra-unavailable failure and surface it as a real error instead of a demo fallback.
        # Same distinction backend/app/routers/predict.py already makes for /predict.
        print(str(e), file=sys.stderr)
        raise SystemExit(2) from e

    print(json.dumps(result) if args.json else result)


if __name__ == "__main__":
    main()
