"""Persistent inference microservice — loads the model ONCE at startup and keeps it warm.

Why this exists: backend/app/routers/predict.py used to shell out to `python -m inference.predict`
per request, which spawns a fresh Python process and reloads torch + the checkpoint every single
call (~3.5s, measured). Fine for one-off uploads, useless for live/frame-by-frame video — this
service fixes that by staying up and answering requests against an already-loaded model
(single-digit-ms to ~100ms per call once warm). Runs in the training venv (has torch/ultralytics);
the main backend (backend/app/routers/predict.py) proxies to this over HTTP on localhost, and
falls back to its own demo response if this service isn't reachable — same honesty pattern as
everywhere else in the project.

Usage:
    uvicorn inference.server:app --port 8001
"""

import tempfile
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, UploadFile

from inference.predict import _load_model, predict

CHECKPOINT_PATH = "models/glenda_binary_yolov8n.pt"
_state: dict = {"loaded": False}


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Warm the model cache once at startup rather than on the first request, so the first real
    # request isn't the slow one.
    if Path(CHECKPOINT_PATH).exists():
        _load_model(CHECKPOINT_PATH)
        _state["loaded"] = True
    yield


# No CORS middleware: this server is only ever called backend-to-backend (by
# backend/app/routers/predict.py), never directly from a browser.
app = FastAPI(lifespan=lifespan)


@app.get("/health")
async def health() -> dict:
    return {"status": "ok", "model_loaded": _state["loaded"]}


@app.post("/infer")
async def infer(image: UploadFile) -> dict:
    if not _state["loaded"]:
        raise HTTPException(503, "No checkpoint loaded")

    suffix = Path(image.filename or "frame.jpg").suffix or ".jpg"
    with tempfile.NamedTemporaryFile(suffix=suffix) as tmp:
        tmp.write(await image.read())
        tmp.flush()
        try:
            return predict(Path(tmp.name), CHECKPOINT_PATH)
        except Exception as e:
            # A bad/corrupt/non-image upload fails inside ultralytics/opencv with whatever
            # exception type they happen to raise — not worth enumerating. This is a real,
            # deliberate 4xx about THIS input, distinct from "server unreachable" (a connection
            # error, which never reaches this line at all). The caller (backend/app/routers/
            # predict.py) relies on that distinction to decide demo-fallback vs. a real error —
            # see its module docstring. Found via a teammate's PR review (#2): before this,
            # any decode failure here surfaced as an unlabeled demo result on the frontend.
            raise HTTPException(422, f"Could not process image: {e}") from e
