# Future roadmap

**Status of everything in this file: not built, not started, not scheduled.** This is an
ideation/planning document for what could come after tonight, written for the team to align on
direction — not a claim about current capability. Nothing here should appear in the pitch deck's
"what it does today" sections; the deck's own Future slide (10) sticks to the four items that are
directly implied by gaps already measured in `docs/EVALUATION.md`. This doc is broader and more
speculative on purpose.

Every item is tagged with its actual size, since "add multi-institution data" and "add a new
clinical domain" are not the same scope of work.

---

## 1. Close the gaps already measured (small–medium, do these first)

Directly justified by `docs/EVALUATION.md`'s own findings — highest priority because the need is
already proven, not hypothetical.

- **Multi-institution training data.** The single biggest lever: our confirmed domain-shift
  finding (zero detections on real footage from a different hospital/camera) traces to GLENDA +
  ENID being one research group's data. Needs partnerships or public multi-site datasets, not more
  epochs on what we have.
- **True-negative examples.** `GLENDA_v1.5_no_pathology.zip` (867MB, already identified, not yet
  downloaded) would let us finally measure a false-positive rate on clean tissue — currently
  completely unmeasured, which is a real gap for a "second-look" tool.
- **Tracked ENID (12,533 frames)** to formally evaluate `inference/tracking.py` beyond one
  spot-verified clip — right now we report "20→1 dedup on one clip worked," not a real metric.
- **Grad-CAM / explainability** — show *why* a region was flagged, not just a box and a score.
  Stretch goal already noted in `docs/PLAN.md`.

## 2. Case-workflow feedback loop (medium)

The case workflow shipped tonight (`docs/CASE_WORKFLOW.md`) already captures something valuable
we're not using yet: every time a doctor **edits** a finding instead of confirming it as-is, that's
a labeled correction — model output vs. ground truth, for free, from real usage.

- Log (doctor-corrected label/location) pairs as a growing, real-world-sourced dataset, clearly
  separated from GLENDA/ENID.
- Once there's enough volume, use it for active-learning-style fine-tuning — prioritize retraining
  on the cases the model got wrong, not blind re-runs.
- Requires: explicit clinician consent/data-use agreement per site before any of this is real (not
  just a technical flip) — this is patient-derived data, not a research benchmark.

## 3. Product surface (medium–large each)

Not modeling work — workflow and integration work, each independently sizable:

- **Hospital-side auth and roles.** Right now `/cases` has no authentication at all — fine for a
  local demo, not for anything beyond it. Needs real login, per-doctor accounts, audit trail of
  who reviewed what.
- **Real patient messaging.** `/cases/{id}/send` is simulated on purpose (see
  `docs/CASE_WORKFLOW.md`) — a real integration means a messaging provider, consent capture, and
  probably legal review before it touches a real patient.
- **EHR integration.** Cases and reports living only in our own sqlite file doesn't fit a real
  hospital's existing systems. HL7/FHIR export would be the standard path, and is a substantial
  project on its own.
- **Analytics/dashboard for a hospital admin** — case volumes, review turnaround time, second-look
  rates over time. Straightforward once there's real case volume to look at.
- **Mobile.** Nothing today has been tested at a true native-app level, only responsive web at
  phone width.

## 4. Model extensions (medium–large)

- **Multi-class anatomical output.** Today's model is binary (lesion / no-lesion) because Uterus
  (16 images) and Ovary (53 images) are too sparse in GLENDA to classify reliably
  (`docs/DATASET.md`). More data per class would unlock this, same lever as item 1.
- **Severity/staging estimation** — a materially harder task than detection, would need its own
  annotated dataset with severity labels; nothing like that is in scope of GLENDA/ENID as-is.
- **Multi-modal correlation** (pre-op ultrasound/MRI vs. intra-op laparoscopic findings) — a
  research-scale project in its own right, not an extension of the current pipeline.

## 5. New clinical domain: uterine (endometrial) cancer detection — flagged, not scoped

Added per team discussion tonight as a direction worth exploring after the event. Being explicit
about what this actually requires, because it's a materially different undertaking from extending
the current detector, not a checkbox add-on:

- **Different clinical presentation and typically a different imaging pathway.** Endometrial
  cancer is usually worked up via transvaginal ultrasound, MRI, hysteroscopy, and biopsy/
  histopathology — not primarily intra-operative laparoscopic camera video the way our current
  lesion detector is. A real system here likely means a largely separate data pipeline and
  possibly a different model architecture (e.g. classification on histopathology slides or MRI
  volumes, not bounding-box detection on laparoscopic frames), not a fine-tune of the existing
  YOLOv8n checkpoint.
- **No dataset review has been done for this yet.** Before any development starts, this needs the
  same rigor `docs/DATASET.md` and `docs/RESEARCH.md` already went through for GLENDA/ENID: find
  the actual public datasets, verify license terms, confirm annotation quality and format, and do
  a literature scan for what's already published (there is very likely existing AI work on
  endometrial cancer histopathology/imaging — that needs to be found and cited honestly, the same
  way `docs/RESEARCH.md` did for endometriosis, before claiming any novelty).
- **One real, publicly known starting point to investigate** (not yet reviewed by this team, not
  verified for license/fit — this is a pointer to go look at, not a claim we've integrated it):
  **TCGA-UCEC** (The Cancer Genome Atlas — Uterine Corpus Endometrial Carcinoma), a public dataset
  with histopathology imaging and genomic data for endometrial cancer, hosted via the NIH Genomic
  Data Commons. Its imaging is histopathology slides, not laparoscopic video — reinforcing the
  point above that this is a different data modality, not an extension of the current pipeline.
- **Recommended next step, not a commitment:** a short, separate research spike (mirroring how
  `docs/RESEARCH.md` and `docs/DATASET.md` were built for this project) before writing any code —
  confirm what data is actually available and licensable, what's already been published, and
  whether laparoscopic imaging is even the right modality before assuming it is.

## Rules that apply to everything in this file

Same as the rest of the project (`CONTRIBUTING.md`): no claiming something is built until it is, no
dataset or metric named here should appear in the pitch deck as if verified, and any new clinical
domain gets its own honest research/dataset review before development — not a claim before the
Homework has been done.
