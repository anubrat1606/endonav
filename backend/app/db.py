"""Lightweight persistence for the case workflow (backend/app/routers/cases.py).

Plain sqlite3 (stdlib, no new dependency, no server process) rather than a hosted database —
this is a hackathon prototype's case tracking, not production PHI storage; see docs/CASE_WORKFLOW.md
for what this does and doesn't claim. The DB file lives outside git (backend/data/, gitignored) —
same reasoning as models/*.pt: local artifact, not source.

This module owns the schema and raw SQL. No ORM — the schema is small enough that one isn't worth
the dependency (consistent with docs/ARCHITECTURE.md "avoid unnecessary infrastructure").
"""

import json
import sqlite3
import uuid
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

DB_PATH = Path(__file__).resolve().parents[1] / "data" / "endonav.db"

SCHEMA = """
CREATE TABLE IF NOT EXISTS cases (
    id TEXT PRIMARY KEY,
    case_label TEXT NOT NULL,
    patient_label TEXT NOT NULL,
    procedure TEXT NOT NULL,
    procedure_date TEXT NOT NULL,
    created_at TEXT NOT NULL,
    report_sent_at TEXT,
    followup_next_step TEXT,
    followup_due_date TEXT,
    followup_status TEXT NOT NULL DEFAULT 'none'
);

CREATE TABLE IF NOT EXISTS findings (
    id TEXT PRIMARY KEY,
    case_id TEXT NOT NULL REFERENCES cases(id),
    created_at TEXT NOT NULL,
    ai_confidence REAL NOT NULL,
    ai_bbox_json TEXT NOT NULL,
    ai_anatomical_region TEXT NOT NULL,
    ai_second_look_flag INTEGER NOT NULL,
    ai_is_demo_data INTEGER NOT NULL DEFAULT 0,
    frame_data_url TEXT,
    review_status TEXT NOT NULL DEFAULT 'pending',
    final_label TEXT,
    final_location TEXT,
    doctor_note TEXT,
    reviewed_at TEXT
);
"""


def _row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
    return dict(row)


@contextmanager
def _connect() -> Iterator[sqlite3.Connection]:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db() -> None:
    with _connect() as conn:
        conn.executescript(SCHEMA)


def _now() -> str:
    return datetime.now(UTC).isoformat()


def create_case(case_label: str, patient_label: str, procedure: str, procedure_date: str) -> dict:
    case_id = str(uuid.uuid4())
    with _connect() as conn:
        conn.execute(
            "INSERT INTO cases (id, case_label, patient_label, procedure, procedure_date, "
            "created_at, followup_status) VALUES (?, ?, ?, ?, ?, ?, 'none')",
            (case_id, case_label, patient_label, procedure, procedure_date, _now()),
        )
    return get_case(case_id)


def list_cases() -> list[dict]:
    with _connect() as conn:
        rows = conn.execute(
            "SELECT c.*, (SELECT COUNT(*) FROM findings f WHERE f.case_id = c.id "
            "AND f.review_status = 'pending') AS pending_review_count "
            "FROM cases c ORDER BY c.created_at DESC"
        ).fetchall()
    return [_row_to_dict(r) for r in rows]


def get_case(case_id: str) -> dict | None:
    with _connect() as conn:
        row = conn.execute("SELECT * FROM cases WHERE id = ?", (case_id,)).fetchone()
    return _row_to_dict(row) if row else None


def create_finding(
    case_id: str,
    ai_confidence: float,
    ai_bbox: dict,
    ai_anatomical_region: str,
    ai_second_look_flag: bool,
    frame_data_url: str | None,
    ai_is_demo_data: bool = False,
) -> dict:
    finding_id = str(uuid.uuid4())
    with _connect() as conn:
        conn.execute(
            "INSERT INTO findings (id, case_id, created_at, ai_confidence, ai_bbox_json, "
            "ai_anatomical_region, ai_second_look_flag, ai_is_demo_data, frame_data_url, "
            "review_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')",
            (
                finding_id,
                case_id,
                _now(),
                ai_confidence,
                json.dumps(ai_bbox),
                ai_anatomical_region,
                int(ai_second_look_flag),
                int(ai_is_demo_data),
                frame_data_url,
            ),
        )
    return get_finding(finding_id)


def list_findings(case_id: str) -> list[dict]:
    with _connect() as conn:
        rows = conn.execute(
            "SELECT * FROM findings WHERE case_id = ? ORDER BY created_at ASC", (case_id,)
        ).fetchall()
    return [_row_to_dict(r) for r in rows]


def get_finding(finding_id: str) -> dict | None:
    with _connect() as conn:
        row = conn.execute("SELECT * FROM findings WHERE id = ?", (finding_id,)).fetchone()
    return _row_to_dict(row) if row else None


def review_finding(
    finding_id: str,
    review_status: str,
    final_label: str | None,
    final_location: str | None,
    doctor_note: str | None,
) -> dict | None:
    with _connect() as conn:
        conn.execute(
            "UPDATE findings SET review_status = ?, final_label = ?, final_location = ?, "
            "doctor_note = ?, reviewed_at = ? WHERE id = ?",
            (review_status, final_label, final_location, doctor_note, _now(), finding_id),
        )
    return get_finding(finding_id)


def mark_report_sent(case_id: str) -> dict | None:
    with _connect() as conn:
        conn.execute("UPDATE cases SET report_sent_at = ? WHERE id = ?", (_now(), case_id))
    return get_case(case_id)


def update_followup(
    case_id: str, next_step: str | None, due_date: str | None, status: str
) -> dict | None:
    with _connect() as conn:
        conn.execute(
            "UPDATE cases SET followup_next_step = ?, followup_due_date = ?, "
            "followup_status = ? WHERE id = ?",
            (next_step, due_date, status, case_id),
        )
    return get_case(case_id)
