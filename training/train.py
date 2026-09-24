"""Train the binary (lesion vs. no-lesion) detector via transfer learning.

Uses Ultralytics YOLO (pretrained YOLOv8n, fine-tuned) — the simplest path that gives a working
detector on a small dataset (see docs/ARCHITECTURE.md "Model choice rationale"). Not trained from
scratch: 373 annotated images is nowhere near enough for that.

Usage:
    python training/train.py --config training/config.yaml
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

    print(f"Training on device={device}, epochs={epochs}, data={data_yaml}")

    model = YOLO("yolov8n.pt")  # pretrained COCO checkpoint, fine-tuned below
    results = model.train(
        data=str(data_yaml),
        epochs=epochs,
        imgsz=config["training"]["image_size"],
        batch=config["training"]["batch_size"],
        device=device,
        project=config["output"]["log_dir"],
        name="glenda_binary",
        exist_ok=True,
        patience=10,
        verbose=True,
    )

    best_weights = Path(results.save_dir) / "weights" / "best.pt"
    checkpoint_dir = Path(config["output"]["checkpoint_dir"])
    checkpoint_dir.mkdir(exist_ok=True)
    dest = checkpoint_dir / "glenda_binary_yolov8n.pt"
    dest.write_bytes(best_weights.read_bytes())
    print(f"\nSaved checkpoint to {dest}")
    print("Document this run in models/README.md per docs/ARCHITECTURE.md reproducibility rules.")


if __name__ == "__main__":
    main()
