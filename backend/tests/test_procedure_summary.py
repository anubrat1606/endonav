import io

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.routers import procedure_summary

client = TestClient(app)


def test_procedure_summary_stub_returns_labeled_demo_data() -> None:
    fake_video = io.BytesIO(b"not a real video, just bytes for the stub")
    response = client.post(
        "/procedure-summary",
        files={"video": ("test.mp4", fake_video, "video/mp4")},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["is_demo_data"] is True
    assert "diagnosis" in body["disclaimer"].lower()
    assert len(body["procedure_map"]) >= 1


def test_procedure_summary_rejects_oversized_video(monkeypatch: pytest.MonkeyPatch) -> None:
    # Avoid actually allocating/sending 300MB in a test — shrink the limit instead.
    monkeypatch.setattr(procedure_summary, "MAX_VIDEO_BYTES", 10)
    oversized = io.BytesIO(b"x" * 11)
    response = client.post(
        "/procedure-summary",
        files={"video": ("huge.mp4", oversized, "video/mp4")},
    )
    assert response.status_code == 413
    assert "too large" in response.json()["detail"].lower()
