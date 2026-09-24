#!/usr/bin/env bash
# One-shot local setup for EndoNav. Safe to re-run.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

PY=python3.12
if ! command -v "$PY" >/dev/null 2>&1; then
  echo "python3.12 not found on PATH."
  echo "This project pins 3.12 because the system default Python is too new for stable"
  echo "PyTorch/pydantic-core wheels (see docs/ARCHITECTURE.md). Install it with:"
  echo "  uv python install 3.12    (recommended, https://docs.astral.sh/uv/)"
  echo "  or: brew install python@3.12"
  exit 1
fi

echo "==> Backend"
cd "$ROOT_DIR/backend"
"$PY" -m venv .venv
source .venv/bin/activate
pip install -q --upgrade pip
pip install -q -r requirements.txt
ruff check .
pytest -q
deactivate

echo "==> Frontend"
cd "$ROOT_DIR/frontend"
if command -v npm >/dev/null 2>&1; then
  npm install
else
  echo "npm not found — install Node.js to set up the frontend."
  exit 1
fi

echo "==> Done. Next:"
echo "  Backend:  cd backend && source .venv/bin/activate && uvicorn app.main:app --reload"
echo "  Frontend: cd frontend && npm run dev"
echo ""
echo "That's enough to run the app against labeled demo data (DEMO DATA badge shows in the UI)."
echo "For REAL inference (a trained model actually running), also set up the ML side — this pulls"
echo "torch/ultralytics, a much bigger download, so it's separate and optional:"
echo "  $PY -m venv training/.venv && source training/.venv/bin/activate"
echo "  pip install -q -r training/requirements.txt"
echo "  uvicorn inference.server:app --port 8001   # keep this running alongside backend/frontend"
echo "You'll also need a trained checkpoint at models/glenda_binary_yolov8n.pt — see models/README.md"
echo "for how it was produced (it's gitignored, not in the repo)."
