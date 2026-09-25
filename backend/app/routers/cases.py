"""Case workflow: AI detects -> doctor decides -> patient is informed -> follow-up is tracked.

This is additive, not a replacement for /predict, /procedure-summary, /live, or /model-info -
none of those change. A case just wraps the existing /predict flow with persistence (see
backend/app/db.py) and a review step, per docs/CASE_WORKFLOW.md.

Hard rule enforced here, not just documented: a patient report can only be generated from
findings a doctor has confirmed or edited. A raw AI finding is never patient-facing, and the API
has no path that skips the review step - see generate_report() below.
"""

import base64
from datetime import datetime
from pathlib import Path

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import Response

from app import db
from app.limits import MAX_IMAGE_BYTES
from app.routers.predict import _demo_response, _run_real_inference
from app.schemas import (
    AnalysisSource,
    Case,
    CaseCreate,
    CaseDetail,
    Finding,
    FindingReviewRequest,
    FollowUpUpdate,
    SendReportResult,
)
from app.services.report import ReportGenerationError, generate_patient_report_pdf

router = APIRouter(prefix="/cases", tags=["cases"])

REPORTS_DIR = Path(__file__).resolve().parents[2] / "data" / "reports"

SOURCE_CODES = {"analyze": "ANL", "procedure-map": "MAP", "live": "LIVE"}
SOURCE_PROCEDURES = {
    "analyze": "Single-frame analysis",
    "procedure-map": "Procedure map (video)",
    "live": "Live analysis session",
}


def _finding_row_to_model(row: dict) -> Finding:
    import json

    return Finding(
        id=row["id"],
        case_id=row["case_id"],
        created_at=row["created_at"],
        ai_confidence=row["ai_confidence"],
        ai_bbox=json.loads(row["ai_bbox_json"]),
        ai_anatomical_region=row["ai_anatomical_region"],
        ai_second_look_flag=bool(row["ai_second_look_flag"]),
        ai_is_demo_data=bool(row["ai_is_demo_data"]),
        frame_data_url=row["frame_data_url"],
        review_status=row["review_status"],
        final_label=row["final_label"],
        final_location=row["final_location"],
        doctor_note=row["doctor_note"],
        reviewed_at=row["reviewed_at"],
    )


def _case_or_404(case_id: str) -> dict:
    case = db.get_case(case_id)
    if case is None:
        raise HTTPException(404, f"No case with id {case_id}")
    return case


@router.post("", response_model=Case)
async def create_case(body: CaseCreate) -> Case:
    row = db.create_case(body.case_label, body.patient_label, body.procedure, body.procedure_date)
    return Case(**row)


@router.get("", response_model=list[Case])
async def list_cases() -> list[Case]:
    return [Case(**row) for row in db.list_cases()]


@router.get("/{case_id}", response_model=CaseDetail)
async def get_case(case_id: str) -> CaseDetail:
    case = _case_or_404(case_id)
    findings = [_finding_row_to_model(f) for f in db.list_findings(case_id)]
    return CaseDetail(**case, findings=findings)


async def _attach_findings(case_id: str, image: UploadFile) -> int:
    """Runs the same detector as /predict on one image and attaches each detected region to the
    case as a pending finding. Reuses predict.py's real/demo logic exactly (same fallback
    behavior, same honesty rules) rather than duplicating it. Returns the number attached."""
    content = await image.read()
    if len(content) > MAX_IMAGE_BYTES:
        raise HTTPException(
            413,
            f"Image too large ({len(content) / 1e6:.1f}MB) — "
            f"limit is {MAX_IMAGE_BYTES / 1e6:.0f}MB",
        )

    result = await _run_real_inference(image.filename or "upload.jpg", content)
    prediction = result if result is not None else _demo_response()

    # Store the actual frame alongside each finding so the case view can render the real
    # bounding box over the real image instead of asking the doctor to take the AI's word for it.
    mime = image.content_type or "image/jpeg"
    frame_data_url = f"data:{mime};base64,{base64.b64encode(content).decode('ascii')}"

    for region in prediction.regions:
        db.create_finding(
            case_id=case_id,
            ai_confidence=region.confidence,
            ai_bbox=region.bbox.model_dump(),
            ai_anatomical_region=region.anatomical_region.value,
            ai_second_look_flag=region.second_look_flag,
            frame_data_url=frame_data_url,
            ai_is_demo_data=prediction.is_demo_data,
        )
    return len(prediction.regions)


def _case_detail(case_id: str) -> CaseDetail:
    case = _case_or_404(case_id)
    findings = [_finding_row_to_model(f) for f in db.list_findings(case_id)]
    return CaseDetail(**case, findings=findings)


@router.post("/{case_id}/analyze", response_model=CaseDetail)
async def analyze_case(case_id: str, image: UploadFile) -> CaseDetail:
    _case_or_404(case_id)
    await _attach_findings(case_id, image)
    return _case_detail(case_id)


MAX_HANDOFF_FRAMES = 8


@router.post("/from-analysis", response_model=CaseDetail)
async def create_case_from_analysis(
    source: AnalysisSource = Form(...),
    images: list[UploadFile] = File(...),
) -> CaseDetail:
    """Hand an /analyze, /procedure-map or /live run straight to surgeon review: opens a case and
    attaches the AI's findings as *pending*. The server re-runs the real model on the frames
    rather than accepting client-supplied findings, so a case can only ever contain genuine
    model output. Nothing here is patient-facing until a doctor confirms or edits a finding."""
    if not images:
        raise HTTPException(422, "At least one frame is required")
    if len(images) > MAX_HANDOFF_FRAMES:
        raise HTTPException(422, f"At most {MAX_HANDOFF_FRAMES} frames per handoff")

    now = datetime.now()
    label = f"AUTO-{SOURCE_CODES[source]}-{now:%m%d-%H%M%S}"
    row = db.create_case(
        case_label=label,
        patient_label="Unassigned",
        procedure=SOURCE_PROCEDURES[source],
        procedure_date=now.date().isoformat(),
    )
    for image in images:
        await _attach_findings(row["id"], image)
    return _case_detail(row["id"])


@router.post("/{case_id}/findings/{finding_id}/review", response_model=Finding)
async def review_finding(case_id: str, finding_id: str, body: FindingReviewRequest) -> Finding:
    _case_or_404(case_id)
    existing = db.get_finding(finding_id)
    if existing is None or existing["case_id"] != case_id:
        raise HTTPException(404, f"No finding {finding_id} on case {case_id}")

    if body.decision.value in ("confirm", "edit") and not body.final_label:
        raise HTTPException(
            422, "final_label is required when confirming or editing a finding"
        )

    row = db.review_finding(
        finding_id,
        review_status=body.decision.value,
        final_label=body.final_label,
        final_location=body.final_location,
        doctor_note=body.doctor_note,
    )
    return _finding_row_to_model(row)


@router.post("/{case_id}/report")
async def generate_report(case_id: str) -> dict:
    case = _case_or_404(case_id)
    findings = db.list_findings(case_id)
    verified = [f for f in findings if f["review_status"] in ("confirm", "edit")]

    try:
        pdf_bytes = generate_patient_report_pdf(case, verified)
    except ReportGenerationError as e:
        raise HTTPException(422, str(e)) from e

    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    (REPORTS_DIR / f"{case_id}.pdf").write_bytes(pdf_bytes)
    return {"case_id": case_id, "report_url": f"/cases/{case_id}/report/file"}


@router.get("/{case_id}/report/file")
async def get_report_file(case_id: str) -> Response:
    path = REPORTS_DIR / f"{case_id}.pdf"
    if not path.exists():
        raise HTTPException(404, "No report generated yet for this case — POST /report first")
    return Response(content=path.read_bytes(), media_type="application/pdf")


@router.post("/{case_id}/send", response_model=SendReportResult)
async def send_report(case_id: str) -> SendReportResult:
    """Simulated only — no WhatsApp/SMS/email integration exists. See docs/CASE_WORKFLOW.md for
    why: sending a real message to a real patient needs a real integration and explicit consent
    flow this hackathon prototype doesn't have. This marks the case as sent and returns the
    message text that *would* be sent, for the demo."""
    _case_or_404(case_id)
    report_path = REPORTS_DIR / f"{case_id}.pdf"
    if not report_path.exists():
        raise HTTPException(422, "No report generated yet for this case — POST /report first")

    updated = db.mark_report_sent(case_id)
    message = (
        "Hello,\n\nYour procedure has been reviewed by your doctor. "
        "Please find your procedure summary attached.\n\n"
        "Please follow the next steps advised by your healthcare provider."
    )
    return SendReportResult(
        case_id=case_id,
        sent_at=updated["report_sent_at"],
        message_preview=message,
        pdf_url=f"/cases/{case_id}/report/file",
    )


@router.patch("/{case_id}/followup", response_model=Case)
async def update_followup(case_id: str, body: FollowUpUpdate) -> Case:
    _case_or_404(case_id)
    row = db.update_followup(case_id, body.next_step, body.due_date, body.status)
    return Case(**row)
