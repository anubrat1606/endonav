# EndoNav — 4-Day Plan

Grounded in [docs/DATASET.md](DATASET.md) (GLENDA: 302/25,682 frames annotated, pixel masks, severe class imbalance) and [docs/RESEARCH.md](RESEARCH.md) (real-time laparoscopic lesion detection already exists in published research + an active clinical trial — our differentiator is the tracking/mapping/second-look layer, not detection itself).

## MVP decision

**Baseline (must-have):**
```
Laparoscopic image → binary lesion/no-lesion detector (transfer learning) →
bounding box or mask overlay → confidence score → single-image demo
```
Binary (lesion vs. no-lesion), not 4-class, because Uterus (8 frames) and Ovary (48 frames) don't have enough annotated data for a reliable per-class model in 4 days. Class-level labels can still be shown as a lower-confidence secondary output if time allows (Day 2 stretch), but the core detector is binary.

**Differentiator (pick one, build after baseline works — see docs/RESEARCH.md for why this and not detection alone is the pitch):**
**Option A + B combined, scoped down:** simple IoU/centroid tracking across consecutive frames of a short demo video → deduplicate repeated detections of the same lesion → aggregate into a procedure-level summary ("N distinct suspicious regions observed, by approximate anatomical class"). This is Option A (tracking) feeding Option B (mapping) — the two are cheap together once detection works, and both are needed for the "procedure-level" pitch, not just one.

**Second-look framing (Option C) is a UI/copy decision, not a separate model** — apply it directly to whatever the detector outputs. Cheap, do it by default.

**Explainability (Option D):** Grad-CAM overlay, stretch goal for Day 4 if the schedule allows — nice for the pitch, not load-bearing for the demo story.

## Why this MVP and not something bigger

- Segmentation across all 4 classes needs more annotated data per class than GLENDA has (see docs/DATASET.md). Attempting it risks an unstable model close to demo day.
- Real-time video is already published clinical research (docs/RESEARCH.md) — we are not competing on speed or on being first; near-real-time/offline processing is fine and should be labeled honestly as such.
- Tracking + mapping is cheap to add once detection works (a few hours of engineering, not new training), and is the one thing the literature scan didn't find combined with endometriosis detection.

## Medical framing rules (applies to all UI copy, docs, and pitch materials)

- Never: "diagnosis," "diagnoses," "detects endometriosis" (unqualified), "clinically validated," "real-time" (unless measured), "replaces a doctor," "determines stage."
- Always: "AI-assisted," "candidate/suspicious region," "requires clinician review," "research prototype," "experimental."
- Every screen that shows a model output carries the disclaimer: *"AI output is an experimental assistive result and does not constitute a diagnosis."*

## Demo vs. real output

- Anything in the frontend backed by an actual model inference call must be visually indistinguishable from nothing else — i.e., don't fake it.
- If placeholder/mock data is used during early frontend development (before the model exists), it must carry a visible `DEMO DATA` badge in the UI, removed only when wired to a real inference call. Track this explicitly in PR descriptions (see `.github/pull_request_template.md`).

## Day-by-day

### Day 1 — Data + baseline
- Download GLENDA_MULTICOLOR (annotated subset, ~21MB) and the full dataset in parallel with everything else.
- Parse COCO-style masks → derive bounding boxes for binary lesion class.
- Sequence-level (not frame-level) train/val/test split — see docs/DATASET.md leakage note.
- Train a transfer-learning baseline (see docs/ARCHITECTURE.md for model choice, Apple M4/MPS — no CUDA).
- Inference script: one image in → prediction + overlay out.
- **End-of-day goal:** `inference/predict.py path/to/image.jpg` produces a bounding box + confidence on a real GLENDA test image.

### Day 2 — Visualization + backend/frontend integration
- Wrap `predict.py` behind the FastAPI `/predict` endpoint (backend already scaffolded, see backend/).
- Frontend: wire the real upload → inference → overlay flow (design already scaffolded, see frontend/).
- Evaluate on the held-out sequence-level test split; record real precision/recall/IoU numbers in docs/ARCHITECTURE.md or a new docs/EVALUATION.md — no invented numbers.
- **End-of-day goal:** a user can upload a real image in the running app and see a real AI-highlighted result.

### Day 3 — Differentiator (tracking + procedure map)
- `inference/video.py`: frame extraction from a short demo clip.
- `inference/tracking.py`: simple IoU/centroid tracker across frames, dedup logic.
- Aggregate tracked detections into a procedure-level summary (region counts, rough class breakdown).
- Frontend: procedure map view + second-look alert UI.
- **End-of-day goal:** the prototype demonstrably does more than single-image classification — this is the pitch's core evidence.

### Day 4 — Polish, evaluation, pitch
- Bug fixes, UI polish pass (re-run ui-ux-pro-max review if time allows).
- Finalize docs/RESEARCH.md with a last literature check.
- Write docs/EVALUATION.md with final honest metrics + limitations.
- Rehearse the demo end-to-end from a clean clone; record a fallback screen-capture video in case live inference fails on stage.
- **End-of-day goal:** a judge understands problem, gap, solution, demo, evaluation, and limitations within a few minutes, and every claim made is one this repo can actually back up.

## Fallback ladder (use if training or data access stalls — don't get stuck, see docs/DATASET.md)

1. Small subset to validate the pipeline end-to-end.
2. Transfer learning (default plan already).
3. Pretrained detector fine-tuned only on the final layers if full fine-tuning is unstable/slow on Day 1.
4. Ship the polished demo on whatever checkpoint is best by end of Day 3, clearly documenting what was actually trained vs. pretrained — never claim more than what's true.

## Risk register

| Risk | Mitigation |
|---|---|
| GLENDA download fails/slow | Try both sources (docs/DATASET.md); flag immediately, don't lose a day to it |
| Binary detector still too weak given tiny annotated set | Fall back further to whole-image binary classification (no localization) + Grad-CAM as pseudo-localization |
| No GPU (Apple Silicon, no CUDA) slows training | Small models, MPS backend, heavy transfer learning, small image size, subset for iteration |
| Tracking is flaky on real GLENDA clips (camera motion, lighting) | Use the simplest tracker (IoU/centroid) and a short, cleanly-lit demo clip for the live demo; document the limitation honestly rather than overselling robustness |
| Two contributors stepping on each other | docs/TASKS.md ownership split + PR-only workflow in CONTRIBUTING.md |
