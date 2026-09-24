# Task split — 4 days, 2 active contributors

> **The event moved up to 2026-09-25.** This doc is the historical record of how Days 1–3 actually went (useful context, keep it) — for the active task list and ground rules right now, go to [docs/FINAL_SPRINT.md](FINAL_SPRINT.md) instead.

**Owners:** @anubrat1606 (repo owner — required reviewer on every PR, per CONTRIBUTING.md), @rishikadhakate.
**@sahitidomudala-hub** has been added as a collaborator but has no assigned track yet — add her section here when scope is decided; don't block on it.

Two roughly parallel tracks so neither person blocks the other most of the time. Sync points are called out explicitly — everything else can run independently on each person's own device/branch.

## Track A — ML/Data (@anubrat1606)
Dataset, model, inference, evaluation. Lives in `data/`, `training/`, `inference/`, `models/`.

## Track B — Product/App (@rishikadhakate)
Backend API, frontend UI, integration, demo polish. Lives in `backend/`, `frontend/`.

---

## Day 1 — Data + baseline

**Track A** — all done 2026-09-24, see docs/PLAN.md Day 1 and models/README.md for details
- [x] Download & verify GLENDA (both variants), confirm docs/DATASET.md's open questions, update the doc with real findings — downloaded the annotated subset; the 867MB no-pathology set intentionally deferred, noted as a limitation
- [x] Parse COCO masks → bounding boxes for binary lesion class — `coco.json` already had bboxes, see `training/prepare_dataset.py`
- [x] Sequence-level train/val/test split script — turned out to need case-level (not just video-level) grouping, see docs/DATASET.md
- [x] Train baseline binary detector; save checkpoint to `models/` with a README — `models/glenda_binary_yolov8n.pt`, documented in `models/README.md`
- [x] `inference/predict.py`: single image in → box + confidence out — verified on a real held-out test image

**Track B**
- [ ] `ui-ux-pro-max` design pass: confirm/extend the scaffolded design system (see frontend/DESIGN.md once generated)
- [x] Backend: flesh out `/predict` endpoint contract (request/response schema) against what Track A's `predict.py` will actually return — done, `backend/app/schemas.py`; Track A's real output already matches it (verified end-to-end)
- [ ] Frontend: landing page + upload screen wired to backend with mock data (labeled `DEMO DATA` per docs/PLAN.md) — built; still needs a manual click-through in an actual browser to confirm file upload works (can't be scripted from an automated browser for security reasons)
- [x] CI green on both backend and frontend from a clean clone

**End of Day 1 sync:** done early — Track A's `predict.py` output shape matches Track B's `/predict` endpoint exactly, confirmed via a live curl request returning `is_demo_data: false` with real detections.

## Day 2 — Visualization + integration

**Track A** — largely pulled forward into Day 1, see above
- [x] Wire real `predict.py` into backend's `/predict` — done (with graceful fallback to demo data when no checkpoint is present, e.g. CI/fresh clones — see `backend/app/routers/predict.py`)
- [x] Run evaluation on the held-out sequence-level test split; write real precision/recall/IoU into `docs/EVALUATION.md` (create it, no invented numbers) — done
- [ ] If time allows: secondary class-level output (Peritoneum/DIE/"other") as a lower-confidence stretch signal

**Track B**
- [ ] Replace mock data with the real `/predict` call end-to-end
- [ ] Overlay rendering (bounding box + confidence on the actual image)
- [ ] Second-look alert component + disclaimer copy (per docs/PLAN.md medical framing rules)

**End of Day 2 sync:** a real uploaded image produces a real AI-highlighted result in the running app. Demo this to each other before moving to Day 3.

## Day 3 — Differentiator: tracking + procedure map ✅ done 2026-09-24 (event moved up — compressed into Day 1's session)

**Track A** — all done
- [x] `inference/video.py`: frame extraction — generic OpenCV, works on any real video
- [x] `inference/tracking.py`: IoU/centroid tracker, dedup logic across frames — verified: 20 raw detections → 1 correct distinct track on the demo clip
- [x] `inference/procedure_summary.py`: orchestrates video → frames → detect → track → `ProcedureSummary`
- [x] `scripts/make_demo_clip.py`: generates the demo clip (real frame + real detector/tracker + **simulated** camera motion — GLENDA has no raw video, see docs/PLAN.md Day 3 for why). **Read that caveat before presenting.**

**Track B** — all done
- [x] Backend: `POST /procedure-summary` (synchronous — a short clip processes in seconds, async wasn't needed; simplest thing that works)
- [x] Frontend: `/procedure-map` is now a real upload flow (was a static mock), same UX pattern as `/analyze`
- [x] Frontend: processing-state UI labeled "offline analysis," not real-time

**End of Day 3 sync — met:** full pipeline demo verified via curl — clip in, tracked/deduplicated detections, procedure map out, `is_demo_data: false`. **Still needs:** a real click-through in an actual browser (file upload can't be scripted from an automated one) — do this together before the event, it's the last unverified link in the chain.

## Day 4 — Polish, evaluation, pitch

**Both, split by strength rather than track:**
- [ ] Bug bash on the full demo path (clean clone → running app → video in → map out)
- [ ] `docs/RESEARCH.md` final literature re-check
- [ ] `docs/EVALUATION.md` finalized with honest metrics + limitations section
- [ ] UI polish pass
- [ ] Pitch deck (see docs/PLAN.md pitch structure if a separate skill/tool is used for slides)
- [ ] Record a fallback demo video in case live inference fails on stage
- [ ] Full rehearsal from a clean clone on both devices

---

## Ground rules for this split

- Update the checkboxes in this file via PR, same as code — don't let it drift from reality.
- If a task is blocked, say so here and in the PR/issue, don't sit on it silently (see CONTRIBUTING.md honesty rules).
- Branch protection means neither of you can merge your own PR — review each other's, or ping @anubrat1606 if scope requires the owner specifically.
