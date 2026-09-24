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

### Day 1 — Data + baseline ✅ done (2026-09-24)
- ~~Download GLENDA_MULTICOLOR (annotated subset, ~21MB) and the full dataset in parallel with everything else.~~ Downloaded `Glenda_v1.5_classes.zip` (373 images/628 annotations) — see docs/DATASET.md for real structure (no-pathology 867MB set not pulled yet).
- ~~Parse COCO-style masks → derive bounding boxes for binary lesion class.~~ `coco.json` already had pixel bboxes, no mask-parsing needed — see `training/prepare_dataset.py`.
- ~~Sequence-level (not frame-level) train/val/test split~~ → turned out to need **case-level** split (54/102 cases span multiple videos) — see docs/DATASET.md.
- ~~Train a transfer-learning baseline~~ YOLOv8n fine-tuned, 30 epochs, MPS backend, ~10 min wall-clock.
- ~~Inference script: one image in → prediction + overlay out.~~ `inference/predict.py`, verified on a real held-out test image.
- **Real test-set metrics:** mAP@0.5 0.222, recall 0.279, precision 0.382 — see docs/EVALUATION.md and models/README.md. In line with published literature on this dataset.

### Day 2 — Visualization + backend/frontend integration (backend wiring done early, rest still open)
- ~~Wrap `predict.py` behind the FastAPI `/predict` endpoint~~ done — `backend/app/routers/predict.py` shells out to the real model when `models/glenda_binary_yolov8n.pt` exists, falls back to the labeled demo stub otherwise (so CI and fresh clones without the checkpoint stay green). Verified end-to-end via curl with `is_demo_data: false` and real detections.
- Frontend: wire the real upload → inference → overlay flow in the browser (design + API call already built, needs a live click-through verification — file-upload can't be scripted from an automated browser for security reasons, so this needs a manual check).
- ~~Evaluate on the held-out sequence-level test split~~ done → docs/EVALUATION.md, honest numbers, limitations stated (no true-negative examples yet, small test set).
- **End-of-day goal:** a user can upload a real image in the running app and see a real AI-highlighted result. *(Backend side confirmed; do a manual click-through in the actual browser to confirm the frontend side.)*

### Day 3 — Differentiator (tracking + procedure map) ✅ done (2026-09-24)
- ~~`inference/video.py`: frame extraction from a short demo clip.~~ Generic OpenCV extraction, works on any real video file.
- ~~`inference/tracking.py`: simple IoU/centroid tracker across frames, dedup logic.~~ Done, unit-verified: 20 raw per-frame detections on the demo clip correctly deduplicated to 1 distinct track.
- ~~Aggregate tracked detections into a procedure-level summary~~ `inference/procedure_summary.py` orchestrates video → frames → detect → track → `ProcedureSummary`. Wired into the backend at `POST /procedure-summary` with the same real/demo-fallback pattern as `/predict`. Verified end-to-end via curl: `is_demo_data: false` with real output.
- ~~Frontend: procedure map view + second-look alert UI.~~ `/procedure-map` is now a real upload flow (was a static mock page), mirrors `/analyze`'s UX pattern.
- **Important honesty note — read before the pitch:** GLENDA does not distribute raw video, only individual extracted frames (see docs/DATASET.md), and the real annotated frames per video are too temporally sparse (gaps of hundreds/thousands of frames) for IoU tracking to mean anything between them. There is no genuine continuous laparoscopic video available to this project. The demo clip (`data/samples/synthetic_demo_clip.mp4`, generated by `scripts/make_demo_clip.py`) uses a **real** GLENDA frame + **real** detector + **real** tracker, with **simulated** camera pan/zoom standing in for actual camera motion. Say this plainly if asked in Q&A — do not let the demo imply this is footage of an actual procedure. See `docs/EVALUATION.md` for the same caveat in evaluation-context.
- **End-of-day goal met:** the prototype demonstrably does more than single-image classification — raw detections get deduplicated into a distinct-region count, which is the pitch's core evidence.

### Post-Day-3 addition: live frame-by-frame analysis (`/live`)

Added after the initial 3-day push, in response to wanting an actual live-video demo, not just upload-and-wait. Two real pieces made this work:

1. **`inference/server.py`** — a persistent process that loads the model once and stays warm. The original `/predict` shelled out to a fresh subprocess per call, which reloads torch + the checkpoint every time (~3.5s measured) — far too slow for frame-by-frame use. Proxying to an already-warm server cuts that to ~30-90ms. See `docs/ARCHITECTURE.md`.
2. **`frontend/app/live/page.tsx`** — plays an uploaded clip, samples a frame to canvas every 400ms, POSTs it to `/predict`, draws the result over the video in sync. Verified end-to-end with real network calls (6 real `/predict` round-trips during a 4s clip, all 200 OK, correct box overlay + second-look alert).

**Codec gotcha, worth remembering:** the first synthetic demo clip (`scripts/make_demo_clip.py`) was encoded with OpenCV's `mp4v` fourcc, which OpenCV happily writes and reads back — but browsers can't decode it (`NotSupportedError: no supported sources` in Chrome). Server-side processing (`/procedure-summary`) worked fine the whole time because it decodes via OpenCV, not a browser, which is exactly why this went unnoticed until the live page needed actual `<video>` playback. Fixed by switching to `avc1` (real H.264, confirmed via read-back). **If you ever generate another demo clip with OpenCV, use `avc1`, not `mp4v`, or it won't play in a browser.**

**Honest framing:** call this "near-real-time, frame-sampled" — never "real-time video" or continuous analysis. The UI states the actual sampling interval (400ms) and shows the measured round-trip latency live rather than just asserting speed.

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
