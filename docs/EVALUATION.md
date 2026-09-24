# Evaluation

Real numbers only — see `CONTRIBUTING.md` honesty rules and `docs/PLAN.md` §"Demo vs. real output". Update this file by re-running `training/evaluate.py` and pasting its actual output; never hand-type a rounded or cherry-picked number.

## Current model (`models/glenda_binary_yolov8n.pt` — GLENDA+ENID combined, 2026-09-24)

Full training details and the complete honest comparison (including the number that *doesn't*
favor this model) are in `models/README.md` — read that table, not just this summary. Headline,
on the benchmark we've tracked throughout (GLENDA-only held-out test, 45 images/91 instances,
never seen during training/model selection):

| Metric | GLENDA-only model (superseded) | GLENDA+ENID model (current) |
|---|---|---|
| Precision | 0.382 | **0.457** |
| Recall | 0.279 | **0.297** |
| mAP@0.5 | 0.222 | **0.244** |
| mAP@0.5:0.95 | 0.090 | **0.105** |

A real, modest improvement across all four metrics from adding ENID's 160 images (a visually
distinct lesion class — see `docs/DATASET.md`), not from more training time: a 60-epoch-instead-
of-30 experiment on GLENDA alone made things *worse* (see `models/README.md`), which is why more
data, not more epochs, is what's reported here as the working lever.

**Context:** the closest published comparable result (HAFF-Net on the GLENDA-only lesion-detection subset, see `docs/RESEARCH.md`) reports mAP@0.5 ≈ 0.29 and recall ≈ 0.268 under 5-fold cross-validation. Our number is close to but still below that — expected for a non-cross-validated single split with less tuning, not a red flag.

## What these numbers mean in practice

- **Recall ≈ 0.3** means the detector still misses roughly 7 in 10 real lesion instances in this test set. This is squarely why the product framing is "candidate region for clinician review," never "detects lesions" — a system with this recall cannot be relied on to catch everything, and must not be presented as if it can.
- **Precision ≈ 0.46** means over half of raised boxes are still false positives. Combined with the recall above, this is a genuinely weak detector by absolute standards — consistent with the field's own numbers on this dataset, not a sign of a bug (see `docs/DATASET.md` — even combined, 533 total annotated images is a small-data regime).
- The **test set is small (45-94 images depending which one)** — these metrics have real uncertainty; don't over-interpret small differences between runs.

## Tracking / procedure-map demo (Day 3)

`inference/tracking.py`'s IoU/centroid tracker was verified on `data/samples/synthetic_demo_clip.mp4`: 20 raw per-frame detections (one real lesion, seen in every extracted frame) correctly deduplicated to **1 distinct track**. That's the mechanism working as intended — the point of this layer is exactly to not over-count the same region across frames.

**No formal tracking accuracy metric (e.g. MOTA) is reported** — there's no ground-truth multi-object track annotation available for this, and with only one lesion in the demo clip there isn't a meaningful precision/recall story to tell yet beyond "it deduplicated correctly in the one case tested." Don't claim a tracking accuracy number that wasn't measured.

**The demo clip itself is synthetic camera motion over a real frame, not real footage** — see `docs/PLAN.md` Day 3 for the full explanation of why (GLENDA doesn't distribute raw video). The detector and tracker are both real and unmodified for this; only the inter-frame motion is simulated.

## Real-world domain shift (2026-09-24)

A teammate found real, open-access surgical videos from published case reports (see
`data/samples/real_footage/README.md` for sources/licensing — CC BY-NC-SA, patient consent
obtained per the papers). **These have no lesion annotations — they cannot be used to train or
formally evaluate the detector** — but running our existing model on them qualitatively is
informative.

Result: **zero detections above our 0.25 confidence threshold** on frames sampled across a real
deep-infiltrating-endometriosis excision video from a different institution/camera system than
GLENDA. Lowering the threshold to 0.01 shows the model isn't blind — raw confidences cluster
around 0.02-0.09 — but it's nowhere near usable. This is a textbook **domain-shift** result:
GLENDA is a single-institution dataset, and our model has only ever seen that institution's
camera/lighting/color profile.

**Report this plainly in the limitations slide.** It's a direct, honest answer to "does this
generalize to other hospitals" (no, not yet) and "what would fix that" (more diverse training
data across institutions and camera systems — a data problem, not a modeling one).

**Re-verified after promoting the GLENDA+ENID combined model** (same-day, after the finding above
was first measured on the GLENDA-only model) — still zero detections above threshold on the same
real footage. Expected: ENID is the same research group/institution set as GLENDA, not a genuinely
different real-world hospital, so it doesn't address this particular gap. Confirms the fix really
is data diversity across institutions specifically, not just more data in general.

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
