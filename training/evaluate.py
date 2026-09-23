"""Evaluate a trained checkpoint on the held-out sequence-level test split.

Not implemented yet (see docs/PLAN.md Day 2). Reports whatever metrics fit the task actually
built (docs/PLAN.md §21 Evaluation) — do not hand-pick a flattering metric, and never invent
numbers here or in docs/EVALUATION.md.

Usage (once implemented):
    python training/evaluate.py --config training/config.yaml --checkpoint models/<name>.pt
"""

import argparse


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", default="training/config.yaml")
    parser.add_argument("--checkpoint", required=True)
    parser.parse_args()

    raise NotImplementedError(
        "Evaluation not yet implemented — see docs/PLAN.md Day 2 and docs/TASKS.md Track A."
    )


if __name__ == "__main__":
    main()
