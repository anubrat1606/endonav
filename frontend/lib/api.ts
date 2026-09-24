import type { ModelInfo, PredictionResult, ProcedureSummary } from "./types";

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
