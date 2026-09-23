import type { PredictionResult, ProcedureSummary } from "./types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export class ApiError extends Error {}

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
    throw new ApiError(`Prediction request failed (${response.status})`);
  }

  return (await response.json()) as PredictionResult;
}

/**
 * The /procedure-summary endpoint doesn't exist yet — that's Day 3 work (tracking + mapping,
 * see docs/PLAN.md). Until then this returns clearly-labeled demo data so the Procedure Map
 * screen can be built and reviewed ahead of the real pipeline. Swap this for a real fetch()
 * once backend/app/routers has a procedure-summary route, and delete this function.
 */
export async function getDemoProcedureSummary(): Promise<ProcedureSummary> {
  return {
    procedure_map: [
      { anatomical_region: "peritoneum", distinct_region_count: 3 },
      { anatomical_region: "left_ovary", distinct_region_count: 1 },
      { anatomical_region: "right_ovary", distinct_region_count: 0 },
      { anatomical_region: "uterus", distinct_region_count: 1 },
    ],
    second_look_count: 2,
    is_demo_data: true,
    disclaimer:
      "AI output is an experimental assistive result and does not constitute a diagnosis.",
  };
}
