# EndoNav

**AI-assisted laparoscopic endometriosis mapping — a research/hackathon prototype.**

> ⚠️ **Not a medical device.** EndoNav is an experimental student research prototype. It is not clinically validated, does not diagnose disease, and is not a substitute for clinician judgment. See [Medical & Ethical Framing](#medical--ethical-framing) below.

## What this is

EndoNav analyzes laparoscopic images/video and highlights *candidate* suspicious regions for clinician review, and (as a differentiator beyond single-image classification) aggregates those detections across a procedure into a visual, explainable summary. Trained on the public [GLENDA](https://ftp.itec.aau.at/datasets/GLENDA/) and [ENID](https://ftp.itec.aau.at/datasets/ENID/) datasets (both CC BY-NC 4.0) combined — see [docs/DATASET.md](docs/DATASET.md).

Detecting endometriosis-like regions in laparoscopic images is an active, non-novel research area (classification, Grad-CAM explainability, U-Net segmentation, YOLO detection all exist in prior work — see [docs/RESEARCH.md](docs/RESEARCH.md)). Our contribution is the **workflow**, not a claim of a novel detector. See [docs/RESEARCH.md](docs/RESEARCH.md) for the honest literature comparison before repeating any positioning claim in a pitch.

## Project status

**Event is 2026-09-25 — see [docs/FINAL_SPRINT.md](docs/FINAL_SPRINT.md) for the active task split and ground rules.** The ML pipeline (data, trained model, evaluation, tracking/procedure-map) is done and verified — see [docs/PLAN.md](docs/PLAN.md) and [docs/TASKS.md](docs/TASKS.md) for how it got there. Do not trust this README for current state; trust the code and the PR history.

## Repository layout

```
endonav/
├── data/            # raw/processed/samples — NEVER committed except tiny licensed samples (see data/README.md)
├── models/          # trained checkpoints — gitignored, documented in docs/DATASET.md + training/config.yaml
├── training/         # train.py, evaluate.py, config.yaml
├── inference/         # predict.py (single image), video.py, tracking.py
├── backend/         # FastAPI service exposing inference to the frontend
├── frontend/         # React/Next.js demo UI
├── scripts/         # setup / dataset download / dev helpers
├── notebooks/        # exploratory analysis only — nothing here is production code
└── docs/            # PLAN, TASKS, DATASET, RESEARCH, ARCHITECTURE
```

## Getting started

### Backend
```bash
cd backend
python3.12 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

### Inference server (optional — for real predictions instead of demo data)
```bash
python3.12 -m venv training/.venv && source training/.venv/bin/activate
pip install -r training/requirements.txt
uvicorn inference.server:app --port 8001
```
Needs a trained checkpoint at `models/glenda_binary_yolov8n.pt` (gitignored — see [models/README.md](models/README.md)). Without this running, the app still works end-to-end against clearly-labeled demo data (see [docs/PLAN.md](docs/PLAN.md) "Demo vs. real output").

See [scripts/setup_env.sh](scripts/setup_env.sh) for a one-shot local setup, and [docs/DATASET.md](docs/DATASET.md) for how to obtain GLENDA (licensed, not included in this repo).

## Medical & Ethical Framing

- Outputs are **candidate regions for clinician review**, never a diagnosis.
- We do not claim clinical validation, guaranteed sensitivity/specificity, or disease staging.
- All UI surfaces carry an explicit "AI-assisted, not a diagnosis" disclaimer.
- See [docs/PLAN.md](docs/PLAN.md) §"Medical framing rules" for the full language policy.

## Contributing & branch rules

`main` is protected — see [CONTRIBUTING.md](CONTRIBUTING.md). Every change goes through a pull request with a passing CI run and an approval from the repo owner before merge.

## License

Code: MIT (see [LICENSE](LICENSE)). GLENDA and ENID are both **CC BY-NC 4.0** — non-commercial use only. Real surgical footage used for demo purposes (`data/samples/real_footage/`, gitignored) is **CC BY-NC-SA 4.0** from an open-access case report — see that folder's own README for source/attribution. Do not redistribute any of this raw data/footage in this repo.
