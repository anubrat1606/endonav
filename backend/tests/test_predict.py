import io

import httpx
import pytest
from fastapi.testclient import TestClient

from app.limits import MAX_IMAGE_BYTES
from app.main import app
from app.routers import predict as predict_router

client = TestClient(app)


def test_predict_falls_back_to_demo_when_inference_server_unreachable(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    # Deterministic regardless of whether a real inference server happens to be running on this
    # machine (it might be, during local dev) - point at a port nothing listens on.
    monkeypatch.setattr(predict_router, "INFERENCE_SERVER_URL", "http://localhost:1")

    fake_image = io.BytesIO(b"irrelevant - connection never succeeds")
    response = client.post(
        "/predict",
        files={"image": ("test.jpg", fake_image, "image/jpeg")},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["is_demo_data"] is True
    assert "diagnosis" in body["disclaimer"].lower()
    assert len(body["regions"]) >= 1


def test_predict_propagates_real_error_for_bad_input_not_demo_data(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    # A reachable inference server that rejects THIS input (e.g. undecodable file, see
    # inference/server.py's 422) must surface as a real error - not get masked as a demo result,
    # which would misleadingly look like an actual prediction. See predict.py's module docstring
    # for why this distinction exists (found via a teammate's PR review).
    async def fake_post(self, url, **kwargs):
        return httpx.Response(422, json={"detail": "Could not process image: bad file"})

    monkeypatch.setattr(httpx.AsyncClient, "post", fake_post)

    fake_image = io.BytesIO(b"corrupt")
    response = client.post(
        "/predict",
        files={"image": ("bad.jpg", fake_image, "image/jpeg")},
    )
    assert response.status_code == 422
    assert "could not process image" in response.json()["detail"].lower()


def test_predict_falls_back_to_demo_when_no_checkpoint_loaded(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    # 503 = server up but no checkpoint - still a real "no model available" situation, not this
    # input's fault, so it should demo-fallback same as an unreachable server.
    async def fake_post(self, url, **kwargs):
        return httpx.Response(503, json={"detail": "No checkpoint loaded"})

    monkeypatch.setattr(httpx.AsyncClient, "post", fake_post)

    fake_image = io.BytesIO(b"irrelevant")
    response = client.post(
        "/predict",
        files={"image": ("test.jpg", fake_image, "image/jpeg")},
    )
    assert response.status_code == 200
    assert response.json()["is_demo_data"] is True


def test_predict_rejects_oversized_image() -> None:
    oversized = io.BytesIO(b"x" * (MAX_IMAGE_BYTES + 1))
    response = client.post(
        "/predict",
        files={"image": ("huge.jpg", oversized, "image/jpeg")},
    )
    assert response.status_code == 413
    assert "too large" in response.json()["detail"].lower()
