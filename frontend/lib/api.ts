import type {
  CaseCreateInput,
  CaseDetail,
  Case as CaseModel,
  Finding,
  FindingReviewInput,
  FollowUpInput,
  ModelInfo,
  PredictionResult,
  ProcedureSummary,
  SendReportResult,
} from "./types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export class ApiError extends Error {}

/**
 * The backend rejects bad uploads with a human-readable `detail` (e.g. 413 "Image too large ...",
 * see backend/app/limits.py). Show that instead of a bare status code so the user knows what to fix.
 */
async function apiErrorFrom(response: Response, fallback: string): Promise<ApiError> {
  try {
    const body = await response.json();
    if (typeof body?.detail === "string" && body.detail) return new ApiError(body.detail);
  } catch {
    // Non-JSON error body — fall through to the generic message.
  }
  return new ApiError(`${fallback} (${response.status})`);
}

/** Shared fetch wrapper for the JSON case-workflow endpoints — same error handling as the calls
 * above, factored out since there are several of these rather than two. */
async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, init);
  } catch {
    throw new ApiError(
      `Could not reach the EndoNav backend at ${API_BASE_URL}. Is it running? (see README "Getting started")`
    );
  }
  if (!response.ok) {
    throw await apiErrorFrom(response, `Request to ${path} failed`);
  }
  return (await response.json()) as T;
}

function jsonBody(body: unknown): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

export async function predictImage(file: File): Promise<PredictionResult> {
  const formData = new FormData();
  formData.append("image", file);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/predict`, {
      method: "POST",
      body: formData,
    });
  } catch {
    throw new ApiError(
      `Could not reach the EndoNav backend at ${API_BASE_URL}. Is it running? (see README "Getting started")`
    );
  }

  if (!response.ok) {
    throw await apiErrorFrom(response, "Prediction request failed");
  }

  return (await response.json()) as PredictionResult;
}

/**
 * Uploads a short clip to /procedure-summary — frame extraction, per-frame detection, tracking
 * and dedup all happen server-side (see inference/procedure_summary.py). Returns is_demo_data:
 * true if the backend has no trained checkpoint available (falls back gracefully rather than
 * erroring — see backend/app/routers/procedure_summary.py).
 */
export async function analyzeProcedureVideo(file: File): Promise<ProcedureSummary> {
  const formData = new FormData();
  formData.append("video", file);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/procedure-summary`, {
      method: "POST",
      body: formData,
    });
  } catch {
    throw new ApiError(
      `Could not reach the EndoNav backend at ${API_BASE_URL}. Is it running? (see README "Getting started")`
    );
  }

  if (!response.ok) {
    throw await apiErrorFrom(response, "Procedure analysis request failed");
  }

  return (await response.json()) as ProcedureSummary;
}

/**
 * Real model status + evaluation metrics (see backend/app/routers/model_info.py) — used for the
 * header status pill and the landing page's evaluation section. Never falls back to a fake
 * value: if this fails, callers should hide the UI it feeds rather than show a guess.
 */
export async function getModelInfo(): Promise<ModelInfo> {
  const response = await fetch(`${API_BASE_URL}/model-info`);
  if (!response.ok) {
    throw new ApiError(`Model info request failed (${response.status})`);
  }
  return (await response.json()) as ModelInfo;
}

// --- Case workflow (see docs/CASE_WORKFLOW.md and backend/app/routers/cases.py) ---
// AI never reaches the patient directly: findings are AI-suggested, doctor-reviewed via
// reviewFinding(), and generateReport() will refuse server-side unless at least one finding has
// been confirmed or edited.

export async function createCase(input: CaseCreateInput): Promise<CaseModel> {
  return apiFetch<CaseModel>("/cases", jsonBody(input));
}

export async function listCases(): Promise<CaseModel[]> {
  return apiFetch<CaseModel[]>("/cases");
}

export async function getCase(caseId: string): Promise<CaseDetail> {
  return apiFetch<CaseDetail>(`/cases/${caseId}`);
}

/**
 * Uploads one frame/image for AI analysis under a case. Reuses the same detector as /predict —
 * this just additionally attaches each detected region to the case as a pending Finding awaiting
 * doctor review.
 */
export async function analyzeCase(caseId: string, file: File): Promise<CaseDetail> {
  const formData = new FormData();
  formData.append("image", file);
  return apiFetch<CaseDetail>(`/cases/${caseId}/analyze`, { method: "POST", body: formData });
}

export async function reviewFinding(
  caseId: string,
  findingId: string,
  input: FindingReviewInput
): Promise<Finding> {
  return apiFetch<Finding>(`/cases/${caseId}/findings/${findingId}/review`, jsonBody(input));
}

export async function generateReport(caseId: string): Promise<{ report_url: string }> {
  return apiFetch<{ report_url: string }>(`/cases/${caseId}/report`, { method: "POST" });
}

export function reportFileUrl(caseId: string): string {
  return `${API_BASE_URL}/cases/${caseId}/report/file`;
}

export async function sendReport(caseId: string): Promise<SendReportResult> {
  return apiFetch<SendReportResult>(`/cases/${caseId}/send`, { method: "POST" });
}

export async function updateFollowup(caseId: string, input: FollowUpInput): Promise<CaseModel> {
  return apiFetch<CaseModel>(`/cases/${caseId}/followup`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export type AnalysisSource = "analyze" | "procedure-map" | "live";

/**
 * Hands an analysis run to surgeon review: the backend opens a case and re-runs the real model
 * on these frames, attaching every detection as a *pending* finding (POST /cases/from-analysis).
 * Frames, not findings, are sent on purpose — the client can't inject results the model didn't
 * produce.
 */
export async function handOffToReview(source: AnalysisSource, frames: Blob[]): Promise<CaseDetail> {
  const formData = new FormData();
  formData.append("source", source);
  frames.forEach((frame, i) => formData.append("images", frame, `frame-${i}.jpg`));
  return apiFetch<CaseDetail>("/cases/from-analysis", { method: "POST", body: formData });
}
