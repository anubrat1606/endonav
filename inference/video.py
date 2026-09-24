"""Frame extraction from a laparoscopic video clip, feeding inference/tracking.py.

Real, generic implementation — works on any video file OpenCV can open. Note for this project
specifically: GLENDA does not distribute raw video files (only individual extracted frames), so
there is no real laparoscopic footage available to exercise this on. See
scripts/make_demo_clip.py and docs/DATASET.md "No-pathology / negative examples" /
docs/EVALUATION.md for how the demo clip used in the pitch was constructed, and why it's
synthetic camera motion over a real frame rather than genuine footage.

Usage:
    python inference/video.py path/to/clip.mp4 --fps 2 --out-dir data/processed/demo_frames
"""

import argparse
from pathlib import Path

import cv2


def extract_frames(video_path: Path, fps: float, out_dir: Path) -> list[Path]:
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise ValueError(f"Could not open video: {video_path}")

    source_fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    frame_interval = max(1, round(source_fps / fps))

    out_dir.mkdir(parents=True, exist_ok=True)
    saved_paths = []
    frame_idx, saved_idx = 0, 0
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        if frame_idx % frame_interval == 0:
            out_path = out_dir / f"frame_{saved_idx:05d}.jpg"
            cv2.imwrite(str(out_path), frame)
            saved_paths.append(out_path)
            saved_idx += 1
        frame_idx += 1

    cap.release()
    return saved_paths


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("video_path", type=Path)
    parser.add_argument("--fps", type=float, default=2.0)
    parser.add_argument("--out-dir", type=Path, default=Path("data/processed/video_frames"))
    args = parser.parse_args()
    paths = extract_frames(args.video_path, args.fps, args.out_dir)
    print(f"Extracted {len(paths)} frames to {args.out_dir}")


if __name__ == "__main__":
    main()
