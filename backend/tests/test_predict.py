import io

from fastapi.testclient import TestClient

from app.limits import MAX_IMAGE_BYTES
from app.main import app

client = TestClient(app)


def test_predict_stub_returns_labeled_demo_data() -> None:
    fake_image = io.BytesIO(b"not a real image, just bytes for the stub")
    response = client.post(
        "/predict",
        files={"image": ("test.jpg", fake_image, "image/jpeg")},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["is_demo_data"] is True
    assert "diagnosis" in body["disclaimer"].lower()
    assert len(body["regions"]) >= 1


def test_predict_rejects_oversized_image() -> None:
    oversized = io.BytesIO(b"x" * (MAX_IMAGE_BYTES + 1))
    response = client.post(
        "/predict",
        files={"image": ("huge.jpg", oversized, "image/jpeg")},
    )
    assert response.status_code == 413
    assert "too large" in response.json()["detail"].lower()
