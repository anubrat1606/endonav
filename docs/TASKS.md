# Task split — 4 days, 2 active contributors

**Owners:** @anubrat1606 (repo owner — required reviewer on every PR, per CONTRIBUTING.md), @rishikadhakate.
**@sahitidomudala-hub** has been added as a collaborator but has no assigned track yet — add her section here when scope is decided; don't block on it.

Two roughly parallel tracks so neither person blocks the other most of the time. Sync points are called out explicitly — everything else can run independently on each person's own device/branch.

## Track A — ML/Data (@anubrat1606)
Dataset, model, inference, evaluation. Lives in `data/`, `training/`, `inference/`, `models/`.

## Track B — Product/App (@rishikadhakate)
Backend API, frontend UI, integration, demo polish. Lives in `backend/`, `frontend/`.

---

## Day 1 — Data + baseline

**Track A**
- [ ] Download & verify GLENDA (both variants), confirm docs/DATASET.md's open questions, update the doc with real findings
- [ ] Parse COCO masks → bounding boxes for binary lesion class
- [ ] Sequence-level train/val/test split script (`training/config.yaml` + split logic)
- [ ] Train baseline binary detector; save checkpoint to `models/` (gitignored) with a README noting exact training command/config used
- [ ] `inference/predict.py`: single image in → box + confidence out

**Track B**
- [ ] `ui-ux-pro-max` design pass: confirm/extend the scaffolded design system (see frontend/DESIGN.md once generated)
- [ ] Backend: flesh out `/predict` endpoint contract (request/response schema) against what Track A's `predict.py` will actually return — **sync point: agree on the JSON shape before Track A finalizes predict.py's return type**
- [ ] Frontend: landing page + upload screen wired to backend with mock data (labeled `DEMO DATA` per docs/PLAN.md)
- [ ] CI green on both backend and frontend from a clean clone

**End of Day 1 sync:** Track A's `predict.py` output shape matches what Track B's `/predict` endpoint expects. If not, whoever notices first opens an issue immediately rather than working around it.

## Day 2 — Visualization + integration

**Track A**
- [ ] Wire real `predict.py` into backend's `/predict` (pair with Track B or hand off via a clean function signature)
- [ ] Run evaluation on the held-out sequence-level test split; write real precision/recall/IoU into `docs/EVALUATION.md` (create it, no invented numbers)
- [ ] If time allows: secondary class-level output (Peritoneum/DIE/"other") as a lower-confidence stretch signal

**Track B**
- [ ] Replace mock data with the real `/predict` call end-to-end
- [ ] Overlay rendering (bounding box + confidence on the actual image)
- [ ] Second-look alert component + disclaimer copy (per docs/PLAN.md medical framing rules)

**End of Day 2 sync:** a real uploaded image produces a real AI-highlighted result in the running app. Demo this to each other before moving to Day 3.

## Day 3 — Differentiator: tracking + procedure map

**Track A**
- [ ] `inference/video.py`: frame extraction from a short demo clip
- [ ] `inference/tracking.py`: IoU/centroid tracker, dedup logic across frames
- [ ] Aggregation logic: tracked detections → procedure-level summary (counts, rough class breakdown)

**Track B**
- [ ] Backend: video upload + async processing endpoint (or simplest thing that works — don't over-engineer, see CONTRIBUTING.md)
- [ ] Frontend: procedure map view (visual aggregation, per docs/PLAN.md output mockup)
- [ ] Frontend: processing-state UI for video (this will not be instant — label it "offline analysis," not real-time, per docs/PLAN.md)

**End of Day 3 sync:** full pipeline demo — video in, tracked/deduplicated detections, procedure map out. This is the pitch's central proof point; don't skip rehearsing it together.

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
