# models/

Checkpoints live here but are gitignored (see root `.gitignore`) — they're large binaries and derived from a CC BY-NC 4.0 dataset, so they inherit its non-commercial restriction and shouldn't be committed regardless.

**Every checkpoint produced must be documented here** once one exists: filename, exact training command, `training/config.yaml` snapshot (or commit hash it was trained from), dataset split used, and date. This is what makes results reproducible — an undocumented checkpoint is functionally lost. See docs/ARCHITECTURE.md "Reproducibility."

## `glenda_binary_yolov8n.pt`

- **Date:** 2026-09-24
- **Command:**
  ```bash
  python training/prepare_dataset.py --config training/config.yaml
  python training/train.py --config training/config.yaml
  ```
- **Base model:** `yolov8n.pt` (Ultralytics COCO-pretrained), fine-tuned — not trained from scratch.
- **Data:** GLENDA v1.5 annotated subset (`Glenda_v1.5_classes.zip`, 373 images / 628 annotations), case-level split (see `docs/DATASET.md`): 71 cases / 269 images train, 15 cases / 59 images val, 16 cases / 45 images test.
- **Task:** binary — all 4 pathology classes collapsed to one `suspicious_region` class (see `docs/PLAN.md` MVP decision). No true-negative (no-pathology) images included yet — every training image has at least one lesion box.
- **Config:** 30 epochs, batch 16, imgsz 640, device `mps` (Apple M4), `training/config.yaml` as committed at this checkpoint's commit.
- **Real held-out test-split metrics** (`python training/evaluate.py --checkpoint models/glenda_binary_yolov8n.pt --split test`, 45 images / 91 instances):

  | Metric | Value |
  |---|---|
  | Precision | 0.382 |
  | Recall | 0.279 |
  | mAP@0.5 | 0.222 |
  | mAP@0.5:0.95 | 0.090 |

  For comparison, recent published work on this same GLENDA subset (HAFF-Net, PMC13443134, see `docs/RESEARCH.md`) reports mAP@0.5 ≈ 0.29 and recall ≈ 0.268 for the closest comparable setup — our numbers land in the same range, which is the honest, expected outcome for a 10-minute fine-tune on 373 images, not a red flag and not a triumph.

- **Known limitations:** no true-negative training data yet (see docs/DATASET.md — `GLENDA_v1.5_no_pathology.zip` not yet pulled in); small test set (45 images) means these numbers have wide uncertainty; anatomical region is not predicted (binary task only) — `inference/predict.py` reports `"unknown"` rather than fabricating a class.
