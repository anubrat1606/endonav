# Evaluation

Real numbers only — see `CONTRIBUTING.md` honesty rules and `docs/PLAN.md` §"Demo vs. real output". Update this file by re-running `training/evaluate.py` and pasting its actual output; never hand-type a rounded or cherry-picked number.

## Baseline binary detector (`models/glenda_binary_yolov8n.pt`)

Full training details in `models/README.md`. Held-out **test** split (case-level, never seen during training or model selection): 45 images, 91 lesion instances.

| Metric | Value |
|---|---|
| Precision | 0.382 |
| Recall | 0.279 |
| mAP@0.5 | 0.222 |
| mAP@0.5:0.95 | 0.090 |

**Context:** the closest published comparable result (HAFF-Net on the same GLENDA lesion-detection subset, see `docs/RESEARCH.md`) reports mAP@0.5 ≈ 0.29 and recall ≈ 0.268 under 5-fold cross-validation. Our single-split, 30-epoch, no-hyperparameter-tuning baseline landing in the same range is the expected, honest outcome — not evidence of a breakthrough and not a failure either.

## What these numbers mean in practice

- **Recall ≈ 0.28** means the detector misses roughly 7 in 10 real lesion instances in this test set. This is squarely why the product framing is "candidate region for clinician review," never "detects lesions" — a system with this recall cannot be relied on to catch everything, and must not be presented as if it can.
- **Precision ≈ 0.38** means most raised boxes are false positives. Combined with low recall, this is a genuinely weak detector by absolute standards — consistent with the field's own numbers on this dataset, not a sign of a bug (see `docs/DATASET.md` — 373 total annotated images is a small-data regime).
- The **test set is small (45 images)** — these metrics have real uncertainty; don't over-interpret small differences between runs.

## Tracking / procedure-map demo (Day 3)

`inference/tracking.py`'s IoU/centroid tracker was verified on `data/samples/synthetic_demo_clip.mp4`: 20 raw per-frame detections (one real lesion, seen in every extracted frame) correctly deduplicated to **1 distinct track**. That's the mechanism working as intended — the point of this layer is exactly to not over-count the same region across frames.

**No formal tracking accuracy metric (e.g. MOTA) is reported** — there's no ground-truth multi-object track annotation available for this, and with only one lesion in the demo clip there isn't a meaningful precision/recall story to tell yet beyond "it deduplicated correctly in the one case tested." Don't claim a tracking accuracy number that wasn't measured.

**The demo clip itself is synthetic camera motion over a real frame, not real footage** — see `docs/PLAN.md` Day 3 for the full explanation of why (GLENDA doesn't distribute raw video). The detector and tracker are both real and unmodified for this; only the inter-frame motion is simulated.

## Known gaps in this evaluation

- **No true-negative examples used.** Training and evaluation both draw only from the annotated-pathology subset — every image has at least one ground-truth box. `GLENDA_v1.5_no_pathology.zip` (867MB) has not been incorporated yet. This means we have no measurement of the false-positive rate on genuinely clean tissue, which matters a lot for a "second-look" tool. Flagged as a real limitation, not glossed over.
- **Binary only** — no per-anatomical-class metrics, because Uterus/Ovary have too few images to evaluate reliably (see `docs/DATASET.md`).
- **No tracking/procedure-map evaluation yet** — that's Day 3 work; this doc covers single-image detection only so far.

## Reproducing

```bash
source training/.venv/bin/activate   # python3.12 venv, see scripts/setup_env.sh
python training/prepare_dataset.py --config training/config.yaml
python training/train.py --config training/config.yaml
python training/evaluate.py --config training/config.yaml --checkpoint models/glenda_binary_yolov8n.pt --split test
```
