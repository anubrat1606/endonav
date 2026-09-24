"""Patient-facing PDF generation.

Hard rule (see docs/CASE_WORKFLOW.md): this only ever renders **doctor-verified** findings
(review_status "confirm" or "edit") — never a raw/pending AI finding, and never a rejected one.
The caller (backend/app/routers/cases.py) enforces that before calling this module; this module
also refuses to render an empty report as a defense-in-depth check, not just a UI nicety.

No AI-internal detail (confidence scores, bounding-box coordinates, model name) appears anywhere
in the output — a patient report states what the doctor concluded, not how the AI got there.
"""

from datetime import date

from fpdf import FPDF

# fpdf2's core fonts (Helvetica etc.) only support Latin-1 — a doctor pasting a note with a smart
# quote, em-dash, or any non-Latin-1 character would otherwise crash report generation outright
# (found by testing this with real generated text). Translate the common offenders to ASCII and
# drop anything else, rather than bundling a Unicode TTF font for a hackathon prototype.
_UNICODE_TO_ASCII = str.maketrans(
    {"—": "-", "–": "-", "‘": "'", "’": "'", "“": '"', "”": '"'}
)


def _pdf_safe(text: str) -> str:
    translated = text.translate(_UNICODE_TO_ASCII)
    return translated.encode("latin-1", errors="replace").decode("latin-1")


def _line(pdf: FPDF, text: str, height: float = 7) -> None:
    """multi_cell, but always from the left margin — fpdf2 can otherwise leave the cursor at a
    narrow x position after certain preceding cell/multi_cell combinations, which then raises
    "Not enough horizontal space to render a single character" on the next call (found by testing
    this end-to-end, not from the docs). Resetting x defensively is cheap and avoids depending on
    fpdf2's internal cursor bookkeeping being exactly right in every sequence we happen to use."""
    pdf.set_x(pdf.l_margin)
    pdf.multi_cell(0, height, _pdf_safe(text))


REGION_LABELS: dict[str, str] = {
    "peritoneum": "peritoneum",
    "left_ovary": "left ovary",
    "right_ovary": "right ovary",
    "uterus": "uterus",
    "unknown": "the observed area",
}

DISCLAIMER = (
    "This is an informational summary of your procedure, prepared to help you understand what "
    "was observed and what your doctor recommends. It is not a substitute for professional "
    "medical advice. Please discuss any questions with your healthcare provider."
)


class ReportGenerationError(ValueError):
    pass


def generate_patient_report_pdf(case: dict, verified_findings: list[dict]) -> bytes:
    if not verified_findings:
        raise ReportGenerationError(
            "No doctor-verified findings to report — a patient report can only be generated "
            "after at least one finding has been confirmed or edited by a doctor."
        )
    if any(f["review_status"] not in ("confirm", "edit") for f in verified_findings):
        raise ReportGenerationError(
            "generate_patient_report_pdf received a finding that wasn't confirmed/edited — "
            "this is a caller bug, not a data problem. Never render pending/rejected findings."
        )

    pdf = FPDF(format="A4")
    pdf.set_auto_page_break(auto=True, margin=20)
    pdf.add_page()

    pdf.set_font("Helvetica", "B", 18)
    pdf.set_text_color(14, 92, 86)  # matches the app's primary teal
    _line(pdf, "Procedure Summary", height=12)

    pdf.set_font("Helvetica", "", 11)
    pdf.set_text_color(60, 60, 60)
    _line(pdf, f"Prepared {date.today().isoformat()} - Case {case['case_label']}", height=8)
    pdf.ln(4)

    pdf.set_font("Helvetica", "", 12)
    pdf.set_text_color(20, 20, 20)
    _line(pdf, f"Procedure: {case['procedure']}")
    _line(pdf, f"Date: {case['procedure_date']}")
    pdf.ln(4)

    pdf.set_font("Helvetica", "B", 13)
    _line(pdf, "What was observed", height=8)
    pdf.set_font("Helvetica", "", 12)

    for i, finding in enumerate(verified_findings, start=1):
        label = finding.get("final_label") or "A finding"
        location = finding.get("final_location") or REGION_LABELS.get(
            finding.get("ai_anatomical_region", "unknown"), "the observed area"
        )
        pdf.set_font("Helvetica", "B", 12)
        _line(pdf, f"{i}. {label}")
        pdf.set_font("Helvetica", "", 12)
        _line(pdf, f"   Location: {location}")
        note = finding.get("doctor_note")
        if note:
            _line(pdf, f"   Doctor's note: {note}")
        pdf.ln(2)

    pdf.ln(4)
    pdf.set_font("Helvetica", "B", 13)
    _line(pdf, "Next steps", height=8)
    pdf.set_font("Helvetica", "", 12)
    next_step = case.get("followup_next_step") or (
        "Please follow the next steps advised by your healthcare provider."
    )
    _line(pdf, next_step)
    due = case.get("followup_due_date")
    if due:
        _line(pdf, f"Recommended by: {due}")

    pdf.ln(8)
    pdf.set_font("Helvetica", "I", 9)
    pdf.set_text_color(110, 110, 110)
    _line(pdf, DISCLAIMER, height=5)

    return bytes(pdf.output())
