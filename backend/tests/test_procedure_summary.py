import io

from fastapi.testclient import TestClient

from app.main import app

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
