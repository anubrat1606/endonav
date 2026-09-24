import io
import subprocess
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.routers import procedure_summary

client = TestClient(app)


def _post_fake_video():
    fake_video = io.BytesIO(b"not a real video, just bytes for the test")
    return client.post(
        "/procedure-summary",
        files={"video": ("test.mp4", fake_video, "video/mp4")},
    )


def test_falls_back_to_demo_when_no_checkpoint(monkeypatch: pytest.MonkeyPatch) -> None:
    # No checkpoint/venv present -> _run_real_analysis returns None before ever touching
    # subprocess, same as a fresh clone with no trained model. This never depends on whether the
    # ambient machine happens to have models/glenda_binary_yolov8n.pt (it does on a contributor's
    # laptop, doesn't in CI) - point at a path that can't exist either way.
    monkeypatch.setattr(procedure_summary, "CHECKPOINT_PATH", Path("/does/not/exist.pt"))

    response = _post_fake_video()
    assert response.status_code == 200
    body = response.json()
    assert body["is_demo_data"] is True
    assert "diagnosis" in body["disclaimer"].lower()
    assert len(body["procedure_map"]) >= 1


def test_propagates_real_error_for_bad_input_not_demo_data(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    # A bad/corrupt upload (inference/procedure_summary.py's CLI exits 2 - see its ValueError
    # handling) must surface as a real error, not get masked as a demo result that would
    # misleadingly look like a real analysis. Mirrors predict.py's real/demo distinction; found
    # via the same class of bug Rishika's PR #2 review caught in /predict.
    monkeypatch.setattr(procedure_summary, "CHECKPOINT_PATH", Path(__file__))
    monkeypatch.setattr(procedure_summary, "TRAINING_VENV_PYTHON", Path(__file__))

    def fake_run(cmd, **kwargs):
        raise subprocess.CalledProcessError(
            returncode=2, cmd=cmd, output="", stderr="Could not open video: bad.mp4"
        )

    monkeypatch.setattr(subprocess, "run", fake_run)

    response = _post_fake_video()
    assert response.status_code == 422
    assert "could not process video" in response.json()["detail"].lower()


def test_falls_back_to_demo_on_unexpected_subprocess_failure(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    # A non-2 exit code is an infra-level failure (crash, missing dependency, etc.), not a
    # statement about the input - still a legitimate demo fallback, same as before this fix.
    monkeypatch.setattr(procedure_summary, "CHECKPOINT_PATH", Path(__file__))
    monkeypatch.setattr(procedure_summary, "TRAINING_VENV_PYTHON", Path(__file__))

    def fake_run(cmd, **kwargs):
        raise subprocess.CalledProcessError(returncode=1, cmd=cmd, output="", stderr="boom")

    monkeypatch.setattr(subprocess, "run", fake_run)

    response = _post_fake_video()
    assert response.status_code == 200
    assert response.json()["is_demo_data"] is True


def test_rejects_oversized_video(monkeypatch: pytest.MonkeyPatch) -> None:
    # Avoid actually allocating/sending 300MB in a test — shrink the limit instead.
    monkeypatch.setattr(procedure_summary, "MAX_VIDEO_BYTES", 10)
    oversized = io.BytesIO(b"x" * 11)
    response = client.post(
        "/procedure-summary",
        files={"video": ("huge.mp4", oversized, "video/mp4")},
    )
    assert response.status_code == 413
    assert "too large" in response.json()["detail"].lower()
