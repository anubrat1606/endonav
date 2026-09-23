"""Frame extraction from a short laparoscopic demo clip.

Not implemented yet — Day 3 differentiator work (see docs/PLAN.md). Feeds inference/tracking.py.

Usage (once implemented):
    python inference/video.py path/to/clip.mp4 --fps 2
"""

import argparse
from pathlib import Path


def extract_frames(video_path: Path, fps: float) -> list[Path]:
    raise NotImplementedError(
        "Frame extraction not yet implemented — see docs/PLAN.md Day 3 and docs/TASKS.md Track A."
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("video_path", type=Path)
    parser.add_argument("--fps", type=float, default=2.0)
    args = parser.parse_args()
    extract_frames(args.video_path, args.fps)


if __name__ == "__main__":
    main()
