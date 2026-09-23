"""Train the lesion detector.

Not implemented yet — this is Day 1 work (see docs/PLAN.md). Deliberately raises rather than
returning a fabricated result: nothing in this repo should claim a trained model exists until
one actually does.

Usage (once implemented):
    python training/train.py --config training/config.yaml
"""

import argparse
from pathlib import Path

import yaml


def load_config(path: str) -> dict:
    with open(path) as f:
        return yaml.safe_load(f)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", default="training/config.yaml")
    args = parser.parse_args()

    config = load_config(args.config)
    if not Path(config["dataset"]["processed_dir"]).exists():
        raise FileNotFoundError(
            f"{config['dataset']['processed_dir']} not found. "
            "Run the dataset preprocessing step first (see docs/DATASET.md)."
        )

    raise NotImplementedError(
        "Training loop not yet implemented — see docs/PLAN.md Day 1 and docs/TASKS.md Track A."
    )


if __name__ == "__main__":
    main()
