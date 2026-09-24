from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_model_info_returns_valid_shape() -> None:
    response = client.get("/model-info")
    assert response.status_code == 200
    body = response.json()
    assert isinstance(body["is_model_loaded"], bool)
    assert body["dataset"] == "GLENDA v1.5 + ENID v1.0 combined"
    # metrics are only present when a checkpoint is actually loaded
    if body["is_model_loaded"]:
        assert 0 <= body["metrics"]["precision"] <= 1
    else:
        assert body["metrics"] is None
