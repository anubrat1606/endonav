# Pitch outline

Slide-by-slide structure for the 2026-09-25 event, following the order in
[docs/FINAL_SPRINT.md](FINAL_SPRINT.md) §3 (problem → existing limitation → existing AI → our gap →
solution → demo → architecture → evaluation → limitations → future).

**Rule for this doc:** every claim below cites the repo doc it comes from. Anything not backed by
`docs/RESEARCH.md`, `docs/EVALUATION.md`, `docs/PLAN.md`, `docs/DATASET.md` or `models/README.md` is
marked **[UNSOURCED]** and must be sourced (or cut) before it goes on a slide. This is an outline,
not a finished deck — no slides were built.

> Numbers below are the **current** model's (GLENDA+ENID, promoted 2026-09-24). `FINAL_SPRINT.md` §1
> still quotes the older GLENDA-only numbers (mAP@0.5 0.222 / recall 0.279) — use the ones here.

---

## 1. Problem
- **Goal of the slide:** why laparoscopic endometriosis review needs help.
- **[UNSOURCED]** Prevalence / diagnostic-delay statistics. Nothing in the repo docs states these.
  Do not put a number here until someone finds a citable source and adds it to `docs/RESEARCH.md`.
- What the repo *does* support: lesions vary widely in appearance — GLENDA alone has four lesion
  types (peritoneum, ovary, deep infiltrating, uterus) and ENID adds a visually distinct fifth
  ("Endo-Dots", small superficial implants) (`docs/DATASET.md`).

## 2. Existing limitation
- Detection performance on public data is modest even in recent published work: HAFF-Net
  reports mAP@0.5 ≈ 0.29 and recall ≈ 0.27 on GLENDA's lesion-detection subset
  (`docs/RESEARCH.md`, `docs/EVALUATION.md`).
- Per-frame detectors do not, by themselves, say how many *distinct* regions a procedure contained —
  the same lesion is re-detected in every frame it appears in (`docs/PLAN.md` MVP decision).

## 3. Existing AI (be generous to prior work)
- Detection of endometriosis-like regions, **including in real time during surgery**, already exists:
  JMIG 2025 multicenter study (112 patients) and clinical trial NCT06873373 (`docs/RESEARCH.md`).
- Single-image work: GLENDA baselines, HAFF-Net, YOLOv8/v9/Faster R-CNN comparisons, a 205k-frame
  custom-dataset study (`docs/RESEARCH.md` table).
- **Do not say** "first AI to detect endometriosis in laparoscopic video" — contradicted by the above.

## 4. Our gap
- Wording to use, from `docs/RESEARCH.md`: *"we did not find"* a published system combining
  (a) per-lesion tracking across frames to suppress duplicate counting, (b) aggregation into a
  procedure-level map, and (c) a second-look human-review framing, for endometriosis.
- Say "we did not find X in our search", **never** "X does not exist".
- The literature re-check is still marked open in `docs/RESEARCH.md` ("Before the final pitch");
  it is @anubrat1606's P0. Update this slide if that pass finds anything new.

## 5. Solution
Three stages (matches the landing page "How it works"):
1. **Detect** — fine-tuned YOLOv8n highlights *candidate* suspicious regions in a frame.
2. **Track** — IoU/centroid tracker deduplicates the same region across frames.
3. **Map & flag** — distinct regions roll up into a procedure-level map with a second-look flag.

Framing rules (`docs/PLAN.md`): "AI-assisted", "candidate/suspicious region", "requires clinician
review", "research prototype". Never "diagnosis", "clinically validated", or unqualified "real-time".

## 6. Demo
Order that matches what has been built: landing → `/analyze` (single image) → `/procedure-map`
(demo clip) → optionally `/live`.
- Say out loud that the demo clip is **real GLENDA frame + real detector + real tracker + simulated
  camera motion** — GLENDA ships no raw video (`docs/PLAN.md` Day 3 honesty note).
- `/live` is "near-real-time, frame-sampled" (a frame every 400 ms, latency shown on screen) —
  never "real-time" (`docs/PLAN.md`).
- Fallback recording is @anubrat1606's task; confirm it plays on the presentation machine.

## 7. Architecture
Use the diagram in `docs/ARCHITECTURE.md`:
`training/ → models/ checkpoint → inference/server.py (model loaded once, ~30–90 ms/frame warm) →
backend/app (FastAPI) → frontend/ (Next.js)`.
- Talking point with real evidence: a persistent inference server cut per-prediction latency from
  ~3.5 s (subprocess per call) to ~30–90 ms (`docs/ARCHITECTURE.md`, `docs/PLAN.md`).
- If the inference server or checkpoint is missing, the app falls back to labeled `DEMO DATA` rather
  than failing silently.

## 8. Evaluation (quote only these)
Held-out test split, GLENDA-only benchmark (45 images / 91 instances), current model
(`docs/EVALUATION.md`, `models/README.md`):

| Metric | Value |
|---|---|
| Precision | 0.457 |
| Recall | 0.297 |
| mAP@0.5 | 0.244 |
| mAP@0.5:0.95 | 0.105 |

- Comparison point: HAFF-Net mAP@0.5 ≈ 0.29 under 5-fold CV — we are close to but below it, on a
  single non-cross-validated split (`docs/EVALUATION.md`).
- What it improved from: GLENDA-only model 0.222 mAP@0.5; adding ENID's 160 images helped, while
  training longer (60 epochs) made it worse (`models/README.md`).
- Say plainly what the numbers mean: recall ≈ 0.3 → misses roughly 7 in 10 real lesions in this test
  set; precision ≈ 0.46 → over half of raised boxes are false positives (`docs/EVALUATION.md`).
- Tracking: one demo clip, 20 raw detections deduplicated to 1 track. **No tracking accuracy metric
  exists** — do not quote one.
- On the *combined* test set the older model scores higher mAP@0.5 (0.325 vs 0.277) because the new
  set includes a class only the new model attempts. It's disclosed in `models/README.md`; be ready
  to explain it rather than hide it.

## 9. Limitations (this slide matters most — judges reward candour)
From `docs/EVALUATION.md` and `models/README.md`:
- **Small data:** 533 annotated images total (373 GLENDA + 160 ENID); test sets of 45–94 images.
- **No true negatives** in training or evaluation → no measured false-positive rate on clean tissue.
- **Domain shift:** zero detections above threshold on real open-access footage from a different
  institution/camera, even after adding ENID (same research group as GLENDA). Fix is more diverse
  multi-institution data, not more epochs.
- **Binary only:** no anatomical-class output (`"unknown"` reported rather than guessed).
- **Demo clip uses simulated camera motion;** tracking is spot-verified on one clip only.
- **Licence:** GLENDA and ENID are CC BY-NC 4.0 → research / non-commercial use only.
- **Not a medical device, not clinically validated.**

## 10. Future
Only things the docs already identify as the next step:
- Multi-institution data for domain shift (`docs/EVALUATION.md`).
- Incorporate the 867 MB no-pathology set for true negatives (`docs/DATASET.md`).
- Tracked ENID variant (12,533 frames) to evaluate the tracker properly (`docs/DATASET.md`).
- Grad-CAM explainability, marked stretch in `docs/PLAN.md`.

---

## Numbers cheat-sheet

| Claim | Value | Source |
|---|---|---|
| Current model precision / recall / mAP@0.5 | 0.457 / 0.297 / 0.244 | `docs/EVALUATION.md` |
| Training set | 405 images / 127 cases | `models/README.md` |
| Total annotated images | 533 (373 + 160) | `docs/DATASET.md` |
| Warm inference latency | ~30–90 ms | `docs/ARCHITECTURE.md` |
| Cold (subprocess) latency | ~3.5 s | `docs/ARCHITECTURE.md` |
| `/live` sampling interval | 400 ms | `docs/PLAN.md`, `frontend/app/live/page.tsx` |
| Tracker on demo clip | 20 detections → 1 track | `docs/EVALUATION.md` |

## Status of this outline
- **Done:** structure + sourced content for slides 2–10, numbers cheat-sheet.
- **Not done:** the actual deck (no slides built); slide 1's problem statistics (unsourced); design.
- **Depends on others:** the literature re-check (@anubrat1606) may change slides 3–4.
