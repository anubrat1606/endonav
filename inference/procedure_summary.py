"""Orchestrates the Day 3 differentiator pipeline: video -> frames -> per-frame detection ->
tracking/dedup -> procedure-level summary. Thin CLI glue over video.py + predict.py + tracking.py
so the backend can invoke one subprocess (see backend/app/routers/procedure_summary.py) rather
than three, mirroring how inference/predict.py is shelled out to for the single-image endpoint.

Usage:
    python inference/procedure_summary.py path/to/clip.mp4 --checkpoint models/glenda_binary_yolov8n.pt --json
"""

import argparse
import json
import tempfile
from pathlib import Path

from inference.predict import predict
from inference.tracking import to_procedure_summary, track_and_dedupe
from inference.video import extract_frames


def analyze_video(
    video_path: Path, checkpoint: str, fps: float = 2.0
) -> dict:
    with tempfile.TemporaryDirectory() as tmp_dir:
        frame_paths = extract_frames(video_path, fps, Path(tmp_dir))
        if not frame_paths:
            raise ValueError(f"No frames extracted from {video_path}")

        per_frame_detections = [
            predict(frame_path, checkpoint)["regions"] for frame_path in frame_paths
        ]

    tracks = track_and_dedupe(per_frame_detections)
    return to_procedure_summary(tracks)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("video_path", type=Path)
    parser.add_argument("--checkpoint", default="models/glenda_binary_yolov8n.pt")
    parser.add_argument("--fps", type=float, default=2.0)
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()

    result = analyze_video(args.video_path, args.checkpoint, args.fps)
    print(json.dumps(result) if args.json else result)


if __name__ == "__main__":
    main()
