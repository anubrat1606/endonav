"""Evaluate a trained checkpoint on the held-out (case-level) test split.

Reports whatever Ultralytics actually measures (precision, recall, mAP@0.5, mAP@0.5:0.95) — see
docs/PLAN.md §21. Do not hand-pick a flattering metric; paste this script's real output into
docs/EVALUATION.md, don't retype rounded/cherry-picked numbers.

Usage:
    python training/evaluate.py --config training/config.yaml --checkpoint models/glenda_binary_yolov8n.pt
"""

import argparse
from pathlib import Path

import yaml
from ultralytics import YOLO


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", default="training/config.yaml")
    parser.add_argument("--checkpoint", required=True)
    parser.add_argument("--split", default="test", choices=["val", "test"])
    args = parser.parse_args()

    with open(args.config) as f:
        config = yaml.safe_load(f)
    data_yaml = Path(config["dataset"]["processed_dir"]) / "data.yaml"

    model = YOLO(args.checkpoint)
    metrics = model.val(data=str(data_yaml), split=args.split)

    print(f"\n=== Evaluation on {args.split} split, checkpoint={args.checkpoint} ===")
    print(f"mAP@0.5:      {metrics.box.map50:.4f}")
    print(f"mAP@0.5:0.95: {metrics.box.map:.4f}")
    print(f"Precision:    {metrics.box.mp:.4f}")
    print(f"Recall:       {metrics.box.mr:.4f}")


if __name__ == "__main__":
    main()
