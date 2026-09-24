"""Train the binary (lesion vs. no-lesion) detector via transfer learning.

Uses Ultralytics YOLO (pretrained, fine-tuned) — the simplest path that gives a working detector
on a small dataset (see docs/ARCHITECTURE.md "Model choice rationale"). Not trained from scratch:
373 annotated images is nowhere near enough for that.

Usage:
    python training/train.py --config training/config.yaml
    python training/train.py --base-model yolov8s.pt --epochs 100 --patience 20 --run-name glenda_binary_s100
"""

import argparse
from pathlib import Path

import torch
import yaml
from ultralytics import YOLO


def pick_device() -> str:
    if torch.backends.mps.is_available():
        return "mps"
    if torch.cuda.is_available():
        return "cuda"
    return "cpu"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", default="training/config.yaml")
    parser.add_argument("--epochs", type=int, default=None, help="override config epochs")
    parser.add_argument("--patience", type=int, default=10, help="early-stopping patience")
    parser.add_argument(
        "--base-model",
        default="yolov8n.pt",
        help="pretrained checkpoint to fine-tune, e.g. yolov8n.pt / yolov8s.pt",
    )
    parser.add_argument(
        "--run-name", default="glenda_binary", help="subdir under training/logs/ for this run"
    )
    parser.add_argument(
        "--checkpoint-name",
        default=None,
        help="filename to save under models/ (default: derived from --run-name)",
    )
    args = parser.parse_args()

    with open(args.config) as f:
        config = yaml.safe_load(f)
    data_yaml = Path(config["dataset"]["processed_dir"]) / "data.yaml"
    if not data_yaml.exists():
        raise FileNotFoundError(
            f"{data_yaml} not found. Run training/prepare_dataset.py first (see docs/DATASET.md)."
        )

    device = pick_device()
    epochs = args.epochs or config["training"]["epochs"]

    print(
        f"Training {args.base_model} on device={device}, epochs={epochs}, "
        f"patience={args.patience}, data={data_yaml}"
    )

    model = YOLO(args.base_model)
    results = model.train(
        data=str(data_yaml),
        epochs=epochs,
        imgsz=config["training"]["image_size"],
        batch=config["training"]["batch_size"],
        device=device,
        project=config["output"]["log_dir"],
        name=args.run_name,
        exist_ok=True,
        patience=args.patience,
        verbose=True,
    )

    best_weights = Path(results.save_dir) / "weights" / "best.pt"
    checkpoint_dir = Path(config["output"]["checkpoint_dir"])
    checkpoint_dir.mkdir(exist_ok=True)
    checkpoint_name = args.checkpoint_name or f"{args.run_name}.pt"
    dest = checkpoint_dir / checkpoint_name
    dest.write_bytes(best_weights.read_bytes())
    print(f"\nSaved checkpoint to {dest}")
    print("Document this run in models/README.md per docs/ARCHITECTURE.md reproducibility rules.")


if __name__ == "__main__":
    main()
