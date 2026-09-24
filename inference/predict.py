"""Single-image inference: laparoscopic image in, candidate suspicious regions out.

Return shape matches backend.app.schemas.PredictionResult exactly (see backend/app/schemas.py —
that file is the contract, not this docstring). is_demo_data is always False here: this module
only runs once a real checkpoint exists, per docs/PLAN.md "Demo vs. real output".

Usage:
    python inference/predict.py path/to/image.jpg --checkpoint models/glenda_binary_yolov8n.pt
"""

import argparse
import json
import uuid
from pathlib import Path

from ultralytics import YOLO

# Anything above this confidence is flagged for the "second-look" UI treatment — a simple,
# documented threshold, not a claim of clinical significance. Tune once real usage/feedback
# exists; there is no principled value yet, this is a placeholder default.
SECOND_LOOK_CONFIDENCE_THRESHOLD = 0.5

_model_cache: dict[str, YOLO] = {}


def _load_model(checkpoint: str) -> YOLO:
    if checkpoint not in _model_cache:
        _model_cache[checkpoint] = YOLO(checkpoint)
    return _model_cache[checkpoint]


def predict(image_path: Path, checkpoint: str = "models/glenda_binary_yolov8n.pt") -> dict:
    """Return a dict matching backend.app.schemas.PredictionResult's shape.

    Bounding boxes are normalized to [0,1] image coordinates (not pixels) to match
    backend/app/schemas.py's BoundingBox — Ultralytics gives pixel xyxy, converted below.
    """
    model = _load_model(checkpoint)
    results = model.predict(source=str(image_path), verbose=False)[0]

    img_w, img_h = results.orig_shape[1], results.orig_shape[0]
    regions = []
    for box in results.boxes:
        x1, y1, x2, y2 = box.xyxy[0].tolist()
        confidence = float(box.conf[0])
        regions.append(
            {
                "id": str(uuid.uuid4()),
                "bbox": {
                    "x_min": x1 / img_w,
                    "y_min": y1 / img_h,
                    "x_max": x2 / img_w,
                    "y_max": y2 / img_h,
                },
                "confidence": confidence,
                # GLENDA's per-class counts are too sparse to train a reliable anatomical
                # classifier (docs/DATASET.md) — the binary detector doesn't predict this,
                # so it's left "unknown" rather than fabricated. See docs/PLAN.md.
                "anatomical_region": "unknown",
                "second_look_flag": confidence >= SECOND_LOOK_CONFIDENCE_THRESHOLD,
            }
        )

    return {
        "regions": regions,
        "is_demo_data": False,
        "disclaimer": (
            "AI output is an experimental assistive result and does not constitute a diagnosis."
        ),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("image_path", type=Path)
    parser.add_argument("--checkpoint", default="models/glenda_binary_yolov8n.pt")
    parser.add_argument(
        "--json", action="store_true", help="machine-readable output (used by backend/)"
    )
    args = parser.parse_args()
    result = predict(args.image_path, args.checkpoint)
    print(json.dumps(result) if args.json else result)


if __name__ == "__main__":
    main()
