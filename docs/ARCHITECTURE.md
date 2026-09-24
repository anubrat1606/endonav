# Architecture

## Stack

- **ML:** Python 3.12 (pinned — this machine ships 3.14 by default, which is too new for stable PyTorch/pydantic-core/Ultralytics wheels as of 2026-09 and fails building from source; use a 3.12 venv, see scripts/setup_env.sh. If 3.12 isn't on a contributor's machine, install via `uv python install 3.12` or Homebrew), PyTorch, OpenCV, Ultralytics (YOLO) if a detector is used.
- **Compute:** Apple Silicon (M4), no CUDA. Use PyTorch's `mps` backend, with a CPU fallback if `mps` is unavailable or unstable for a given op. Do not hardcode `device="cuda"` anywhere.
- **Backend:** FastAPI (Python), serving inference to the frontend over a small JSON API.
- **Frontend:** React (Next.js), styled per the design system established via the `ui-ux-pro-max` skill (see frontend/DESIGN.md).
- **Storage:** local filesystem only (`data/`, `models/`) — no database, no cloud infra. Don't add either unless a concrete need shows up.

## Pipeline

```
GLENDA dataset
      ↓
training/ (preprocessing, split, train.py, evaluate.py)
      ↓
models/ (checkpoint, gitignored)
      ↓
inference/server.py — persistent process, training venv, model loaded ONCE at startup
  (inference/predict.py + tracking.py + procedure_summary.py underneath)
      ↓  HTTP, localhost:8001, ~30-90ms/frame once warm
backend/app (FastAPI, localhost:8000) — proxies /predict to inference/server.py;
  /procedure-summary still shells out to a subprocess (one call handles a whole
  clip, so per-call subprocess overhead isn't the bottleneck there the way it
  was for single-frame /predict)
      ↓
frontend/ (upload, overlay, procedure map, live analysis, second-look UI)
```

**Why a persistent inference server and not just a subprocess per request:** the first version of
`/predict` shelled out to `python -m inference.predict` per call — simple, but every call reloads
torch and the checkpoint from scratch (~3.5s measured). Fine for a one-off upload, not for the
live/frame-by-frame video use case, which needs low latency per frame. `inference/server.py` loads
the model once at startup and stays warm; `backend/app/routers/predict.py` proxies to it over
HTTP and falls back to demo data if it's unreachable (same pattern as everywhere else). Run it via
`.claude/launch.json`'s `inference-server` config, or `uvicorn inference.server:app --port 8001`
from the training venv.

## API contract (backend/app)

Defined formally in `backend/app/schemas.py` — that file is the source of truth, not this doc. Keep them in sync; if they drift, trust the code.

## Model choice rationale

Binary lesion/no-lesion, not 4-class — see docs/DATASET.md for the annotation-count reasoning. Prefer a small, pretrained backbone (e.g. a lightweight YOLO variant or a ResNet/EfficientNet classifier + Grad-CAM as pseudo-localization if a full detector proves unstable in the time available) over anything trained from scratch. Document whatever is actually used here once Day 1 lands — don't leave this section aspirational once real code exists.

## Reproducibility

- All training runs go through `training/config.yaml` — no magic numbers in `train.py`.
- Checkpoints are gitignored; instead, document (in `models/README.md`, create on first real checkpoint) the exact command + config + dataset split used to produce each one.
- No absolute paths — use relative paths or environment variables (`.env`, see `.env.example`).
