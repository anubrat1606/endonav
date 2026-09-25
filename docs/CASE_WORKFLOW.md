# Case workflow

Everything from "a scan comes in" to "the patient hears what was found" — layered on top of the
existing `/predict` detector, not replacing it. This is additive: `/predict`, `/procedure-summary`,
`/live`, `/model-info` are all untouched by this feature.

## Core principle

**AI detects → doctor decides → patient is informed → follow-up is tracked.**

The AI is only responsible for finding candidate regions. It is never responsible for deciding
what a finding means, and its output never reaches a patient directly — a doctor always sits
between an AI finding and anything the patient sees. This isn't just a UI convention; the API
enforces it structurally (see "What the API guarantees" below).

## Flow

```
Case created (case label, de-identified patient label, procedure, date)
      ↓
Scan uploaded under that case → POST /cases/{id}/analyze
      ↓  (reuses the same detector as /predict — no separate model)
AI finding attached to the case, status "pending"
      ↓
Doctor reviews each finding → POST /cases/{id}/findings/{fid}/review
      ├─ confirm  → doctor accepts the AI's suggestion as-is, adds a patient-facing label
      ├─ edit     → doctor corrects the label/location before accepting
      └─ reject   → doctor dismisses it; the original AI result is kept in the DB (not deleted),
                    just excluded from anything patient-facing
      ↓
Patient report generated → POST /cases/{id}/report
      (only from confirm/edit findings — plain language, no confidence scores, no bounding
      boxes, no model name; see backend/app/services/report.py)
      ↓
Simulated send → POST /cases/{id}/send
      (marks report_sent_at, returns the message text that *would* be sent — no real
      WhatsApp/SMS/email integration exists)
      ↓
Follow-up tracked → PATCH /cases/{id}/followup (next step, due date, status)
```

## What the API guarantees, not just documents

- `POST /cases/{id}/report` refuses (422) unless at least one finding on the case is `confirm` or
  `edit`. Checked twice: once in the router, once again inside
  `generate_patient_report_pdf` itself as defense-in-depth.
- `POST /cases/{id}/send` refuses (422) unless a report has already been generated for that case.
- A finding's original AI values (`ai_confidence`, `ai_bbox`, `ai_anatomical_region`,
  `ai_is_demo_data`) are never overwritten by a review — the doctor's decision is stored
  alongside them (`final_label`, `final_location`, `doctor_note`, `review_status`), so both the
  raw AI output and the doctor's correction stay auditable.
- `confirm`/`edit` require a non-empty `final_label` (422 otherwise) — a doctor can't confirm a
  finding without stating what it is in patient-facing language.
- Every finding created via `/analyze` carries `ai_is_demo_data`, propagated from the same
  `is_demo_data` flag `/predict` already uses — a finding created when no trained checkpoint was
  loaded is marked as such, same honesty rule as everywhere else in this project (see the
  `DemoDataBadge` component).

## What's simulated, not real

- **Patient messaging** — `POST /cases/{id}/send` is simulated only. It returns the message text
  that would be sent and marks the case as sent; no WhatsApp/SMS/email provider is integrated.
  Building that needs a real provider, a consent flow, and patient contact-info handling this
  hackathon prototype doesn't have.
- **Patient identity** — `patient_label` is a free-text de-identified label (e.g. "P-1024"), not a
  real patient record. There's no patient-facing login or identity verification.
- **Access control** — there's no auth on the case-workflow endpoints; anyone who can reach the
  backend can create cases and review findings. Fine for a local demo, not for anything handling
  real PHI.

## Automatic hand-off from the analysis screens

Every run on `/analyze`, `/procedure-map` and `/live` that finds at least one candidate region is
opened as a case automatically (`POST /cases/from-analysis`), labelled `AUTO-ANL-…`,
`AUTO-MAP-…` or `AUTO-LIVE-…`, patient `Unassigned`, with every finding **pending** surgeon review.

- The client sends **frames, not findings** — the server re-runs the real model on them, so a case
  can only ever contain genuine model output.
- `/procedure-map` sends one representative frame per tracked region; `/live` keeps up to 4 of the
  strongest frames (spaced ≥2 s apart) and opens **one** case when the clip ends (or on demand),
  rather than one case per 400 ms sample.
- Same gates as any other case: no report and no (simulated) send until a doctor confirms or edits
  a finding. The dashboard shows how many findings are still awaiting a surgeon.

## Storage

Plain sqlite3 (`backend/app/db.py`, stdlib only) — `backend/data/endonav.db`, gitignored. No ORM,
no hosted database: consistent with docs/ARCHITECTURE.md's "avoid unnecessary infrastructure".
Generated PDFs land in `backend/data/reports/`, also gitignored — both are local run artifacts,
not source.

## Frontend

- `/cases` — dashboard, lists all cases with status.
- `/cases/new` — case creation form.
- `/cases/[id]` — case detail: upload a scan, review each finding (confirm / edit & confirm /
  reject), generate and view the PDF report, simulate sending it, set follow-up.

Reuses the existing design system (`Button`, `UploadDropzone`, `OverlayImage`, `Disclaimer`,
`DemoDataBadge`) rather than introducing new visual patterns.
