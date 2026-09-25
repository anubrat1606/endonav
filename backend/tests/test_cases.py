import io
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import db
from app.main import app
from app.routers import predict as predict_router

client = TestClient(app)


@pytest.fixture(autouse=True)
def isolated_db(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    """Every test gets its own sqlite file — cases/findings must not leak between tests (e.g. a
    "list has N cases" assertion would be flaky if tests shared state). Also forces the demo
    fallback deterministically (see test_predict.py for why): analyze() reuses predict.py's
    _run_real_inference, which would otherwise behave differently depending on whether a real
    inference server happens to be running on this machine during local dev."""
    monkeypatch.setattr(db, "DB_PATH", tmp_path / "test.db")
    monkeypatch.setattr("app.routers.cases.REPORTS_DIR", tmp_path / "reports")
    monkeypatch.setattr(predict_router, "INFERENCE_SERVER_URL", "http://localhost:1")
    db.init_db()


def _create_case() -> dict:
    response = client.post(
        "/cases",
        json={
            "case_label": "ENDO-002",
            "patient_label": "P-1024",
            "procedure": "Laparoscopy",
            "procedure_date": "2026-09-25",
        },
    )
    assert response.status_code == 200
    return response.json()


def _analyze(case_id: str) -> dict:
    # No inference server in CI -> demo fallback, same as /predict tests. That's fine here: this
    # suite tests the case-workflow logic (review/report/send gating), not detection accuracy.
    fake_image = io.BytesIO(b"irrelevant for demo fallback")
    response = client.post(
        f"/cases/{case_id}/analyze",
        files={"image": ("test.jpg", fake_image, "image/jpeg")},
    )
    assert response.status_code == 200
    return response.json()


def test_create_and_list_case() -> None:
    case = _create_case()
    assert case["case_label"] == "ENDO-002"
    assert case["followup_status"] == "none"

    response = client.get("/cases")
    assert response.status_code == 200
    assert len(response.json()) == 1


def test_get_nonexistent_case_404() -> None:
    response = client.get("/cases/does-not-exist")
    assert response.status_code == 404


def test_analyze_attaches_pending_findings_to_case() -> None:
    case = _create_case()
    detail = _analyze(case["id"])
    assert len(detail["findings"]) >= 1
    assert all(f["review_status"] == "pending" for f in detail["findings"])
    # No inference server in this test env -> every finding here came from the demo fallback,
    # and must say so (see backend/app/services/report.py: never treat demo output as real).
    assert all(f["ai_is_demo_data"] is True for f in detail["findings"])


def test_report_refused_without_any_verified_finding() -> None:
    case = _create_case()
    _analyze(case["id"])

    response = client.post(f"/cases/{case['id']}/report")
    assert response.status_code == 422
    assert "no doctor-verified findings" in response.json()["detail"].lower()


def test_reject_does_not_unlock_report_generation() -> None:
    case = _create_case()
    detail = _analyze(case["id"])
    finding_id = detail["findings"][0]["id"]

    response = client.post(
        f"/cases/{case['id']}/findings/{finding_id}/review", json={"decision": "reject"}
    )
    assert response.status_code == 200
    assert response.json()["review_status"] == "reject"

    response = client.post(f"/cases/{case['id']}/report")
    assert response.status_code == 422


def test_confirm_requires_final_label() -> None:
    case = _create_case()
    detail = _analyze(case["id"])
    finding_id = detail["findings"][0]["id"]

    response = client.post(
        f"/cases/{case['id']}/findings/{finding_id}/review", json={"decision": "confirm"}
    )
    assert response.status_code == 422
    assert "final_label is required" in response.json()["detail"].lower()


def test_full_workflow_confirm_report_send_followup() -> None:
    case = _create_case()
    detail = _analyze(case["id"])
    finding_id = detail["findings"][0]["id"]

    review = client.post(
        f"/cases/{case['id']}/findings/{finding_id}/review",
        json={
            "decision": "confirm",
            "final_label": "Superficial endometriosis lesion",
            "final_location": "Left pelvic region",
            "doctor_note": "Small lesion observed",
        },
    )
    assert review.status_code == 200
    assert review.json()["review_status"] == "confirm"

    report = client.post(f"/cases/{case['id']}/report")
    assert report.status_code == 200
    report_url = report.json()["report_url"]

    pdf = client.get(report_url)
    assert pdf.status_code == 200
    assert pdf.headers["content-type"] == "application/pdf"
    assert pdf.content[:4] == b"%PDF"

    # Sending before a report exists must fail — check on a fresh, unreported case.
    other_case = _create_case()
    send_too_early = client.post(f"/cases/{other_case['id']}/send")
    assert send_too_early.status_code == 422

    send = client.post(f"/cases/{case['id']}/send")
    assert send.status_code == 200
    body = send.json()
    assert body["simulated"] is True
    assert "reviewed by your doctor" in body["message_preview"].lower()

    case_after_send = client.get(f"/cases/{case['id']}")
    assert case_after_send.json()["report_sent_at"] is not None

    followup = client.patch(
        f"/cases/{case['id']}/followup",
        json={"next_step": "Follow-up consultation", "due_date": "2026-10-25", "status": "pending"},
    )
    assert followup.status_code == 200
    assert followup.json()["followup_status"] == "pending"


def test_review_unknown_finding_404() -> None:
    case = _create_case()
    response = client.post(
        f"/cases/{case['id']}/findings/does-not-exist/review", json={"decision": "reject"}
    )
    assert response.status_code == 404


def test_report_file_404_before_generation() -> None:
    case = _create_case()
    response = client.get(f"/cases/{case['id']}/report/file")
    assert response.status_code == 404


def _handoff(source: str, n_frames: int = 1):
    files = [
        ("images", (f"frame{i}.jpg", io.BytesIO(b"demo-fallback frame"), "image/jpeg"))
        for i in range(n_frames)
    ]
    return client.post("/cases/from-analysis", data={"source": source}, files=files)


def test_handoff_opens_case_with_pending_ai_findings_for_surgeon_review() -> None:
    response = _handoff("procedure-map", n_frames=2)
    assert response.status_code == 200
    case = response.json()
    assert case["case_label"].startswith("AUTO-MAP-")
    assert case["patient_label"] == "Unassigned"
    assert case["procedure"] == "Procedure map (video)"
    assert len(case["findings"]) >= 2  # one analysis per frame, each attaches its detections
    assert all(f["review_status"] == "pending" for f in case["findings"])
    assert all(f["frame_data_url"].startswith("data:image/jpeg;base64,") for f in case["findings"])

    listed = client.get("/cases").json()
    assert [c["id"] for c in listed] == [case["id"]]
    assert listed[0]["pending_review_count"] == len(case["findings"])


def test_handoff_case_cannot_reach_patient_before_doctor_review() -> None:
    case = _handoff("analyze").json()
    assert client.post(f"/cases/{case['id']}/report").status_code == 422
    assert client.post(f"/cases/{case['id']}/send").status_code == 422


def test_handoff_rejects_unknown_source_and_too_many_frames() -> None:
    assert _handoff("somewhere-else").status_code == 422
    assert _handoff("live", n_frames=9).status_code == 422
