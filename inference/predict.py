"""Single-image inference: laparoscopic image in, candidate suspicious regions out.

Not implemented yet (see docs/PLAN.md Day 1 "End-of-day goal"). Its return shape must match
backend/app/schemas.py's DetectedRegion/PredictionResult exactly — that file is the contract,
not this docstring. Update both together if the shape needs to change, and say so in the PR.

Usage (once implemented):
    python inference/predict.py path/to/image.jpg
"""

import argparse
from pathlib import Path


def predict(image_path: Path) -> dict:
    """Return a dict matching backend.app.schemas.PredictionResult's shape.

    is_demo_data must be False once this actually runs a real model — that flag is the whole
    point of the honesty rule in docs/PLAN.md "Demo vs. real output".
    """
    raise NotImplementedError(
        "Inference not yet implemented — see docs/PLAN.md Day 1 and docs/TASKS.md Track A."
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("image_path", type=Path)
    args = parser.parse_args()
    result = predict(args.image_path)
    print(result)


if __name__ == "__main__":
    main()
