"""Build a short SYNTHETIC demo clip for the tracking/procedure-map pitch demo.

Why this exists: GLENDA does not distribute raw laparoscopic video, only individual extracted
frames (see docs/DATASET.md), so there is no real footage available to demo frame-by-frame
tracking on. This script takes one real GLENDA frame and applies simulated camera pan/zoom across
a short sequence of synthetic frames, so inference/tracking.py has something with genuine,
continuous spatial motion to track across.

What's real and what's not, precisely:
  - REAL: the source frame (actual GLENDA laparoscopic image), the detector, the tracker algorithm.
  - SYNTHETIC: the camera motion between frames (affine pan/zoom) — this is not footage of the
    camera actually moving during the procedure.

This clip is for demonstrating the tracking mechanism only. Never present it, or any output
derived from it, as a real procedure recording — the demo UI must keep this labeled.

Usage:
    python scripts/make_demo_clip.py
"""

import argparse
from pathlib import Path

import cv2
import numpy as np

DEFAULT_SOURCE = (
    "data/raw/glenda_v1.5_classes/Glenda_v1.5_classes/frames/"
    "c_127_v_(video_3756.mp4)_f_40.jpg"
)


def make_synthetic_clip(
    source_image: Path, out_path: Path, num_frames: int = 40, fps: int = 10
) -> None:
    img = cv2.imread(str(source_image))
    if img is None:
        raise ValueError(f"Could not read source image: {source_image}")
    h, w = img.shape[:2]

    # avc1 (H.264), not mp4v (MPEG-4 Part 2) — mp4v encodes fine but isn't decodable by browsers,
    # which silently breaks any <video> playback (found by testing the live-analysis page: Chrome
    # threw "NotSupportedError: no supported sources" on an mp4v file). avc1 opens directly via
    # OpenCV's ffmpeg backend on this machine, no fallback warning, and produces real h264.
    fourcc = cv2.VideoWriter_fourcc(*"avc1")
    writer = cv2.VideoWriter(str(out_path), fourcc, fps, (w, h))

    rng = np.random.default_rng(seed=42)
    # Gentle, monotonic pan + slow zoom-in — plausible as a slow, deliberate laparoscopic
    # camera move, not the erratic path a random walk would produce.
    pan_x = rng.uniform(-0.06, 0.06) * w
    pan_y = rng.uniform(-0.06, 0.06) * h

    for i in range(num_frames):
        t = i / (num_frames - 1)
        scale = 1.0 + 0.12 * t  # slow zoom-in over the clip
        dx = pan_x * t
        dy = pan_y * t

        center = (w / 2, h / 2)
        matrix = cv2.getRotationMatrix2D(center, angle=0, scale=scale)
        matrix[0, 2] += dx
        matrix[1, 2] += dy

        frame = cv2.warpAffine(img, matrix, (w, h), borderMode=cv2.BORDER_REFLECT)
        writer.write(frame)

    writer.release()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=Path(DEFAULT_SOURCE))
    parser.add_argument(
        "--out", type=Path, default=Path("data/samples/synthetic_demo_clip.mp4")
    )
    parser.add_argument("--frames", type=int, default=40)
    parser.add_argument("--fps", type=int, default=10)
    args = parser.parse_args()

    args.out.parent.mkdir(parents=True, exist_ok=True)
    make_synthetic_clip(args.source, args.out, args.frames, args.fps)
    print(f"Wrote synthetic demo clip: {args.out}")
    print("Real source frame + real detector + real tracker; camera motion is simulated.")


if __name__ == "__main__":
    main()
