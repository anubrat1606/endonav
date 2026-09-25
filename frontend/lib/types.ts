/**
 * Mirrors backend/app/schemas.py. That file is the source of truth — if these drift apart,
 * trust the backend and update this file, not the other way around.
 */

export type AnatomicalRegion =
  | "peritoneum"
  | "left_ovary"
  | "right_ovary"
  | "uterus"
  | "unknown";

export interface BoundingBox {
  x_min: number;
  y_min: number;
  x_max: number;
  y_max: number;
}

export interface DetectedRegion {
  id: string;
  bbox: BoundingBox;
  confidence: number;
  anatomical_region: AnatomicalRegion;
  second_look_flag: boolean;
}

export interface PredictionResult {
  regions: DetectedRegion[];
  is_demo_data: boolean;
  disclaimer: string;
}

export interface ProcedureMapEntry {
  anatomical_region: AnatomicalRegion;
  distinct_region_count: number;
}

export interface TrackedRegionPreview {
  track_id: string;
  anatomical_region: AnatomicalRegion;
  confidence: number;
  second_look_flag: boolean;
  frame_data_url: string;
  bbox: BoundingBox;
}

export interface ProcedureSummary {
  procedure_map: ProcedureMapEntry[];
  second_look_count: number;
  tracked_regions: TrackedRegionPreview[];
  is_demo_data: boolean;
  disclaimer: string;
}

export interface ModelMetrics {
  precision: number;
  recall: number;
  map_50: number;
  map_50_95: number;
  test_images: number;
  test_instances: number;
}

export interface ModelInfo {
  is_model_loaded: boolean;
  checkpoint_name: string | null;
  task: string;
  dataset: string;
  train_images: number;
  val_images: number;
  test_images: number;
  metrics: ModelMetrics | null;
}

// --- Case workflow (see docs/CASE_WORKFLOW.md) ---
// AI never reaches the patient directly: a Finding is AI-suggested, doctor-reviewed, and only a
// confirmed/edited Finding can ever appear in a generated report.

export type ReviewDecision = "confirm" | "edit" | "reject";
export type ReviewStatus = "pending" | ReviewDecision;

export interface CaseCreateInput {
  case_label: string;
  patient_label: string;
  procedure: string;
  procedure_date: string;
}

export interface Finding {
  id: string;
  case_id: string;
  created_at: string;
  ai_confidence: number;
  ai_bbox: BoundingBox;
  ai_anatomical_region: AnatomicalRegion;
  ai_second_look_flag: boolean;
  ai_is_demo_data: boolean;
  frame_data_url: string | null;
  review_status: ReviewStatus;
  final_label: string | null;
  final_location: string | null;
  doctor_note: string | null;
  reviewed_at: string | null;
}

export interface Case {
  id: string;
  case_label: string;
  patient_label: string;
  procedure: string;
  procedure_date: string;
  created_at: string;
  report_sent_at: string | null;
  followup_next_step: string | null;
  followup_due_date: string | null;
  followup_status: string;
  pending_review_count: number;
}

export interface CaseDetail extends Case {
  findings: Finding[];
}

export interface FindingReviewInput {
  decision: ReviewDecision;
  final_label?: string | null;
  final_location?: string | null;
  doctor_note?: string | null;
}

export interface FollowUpInput {
  next_step?: string | null;
  due_date?: string | null;
  status: string;
}

export interface SendReportResult {
  case_id: string;
  sent_at: string;
  simulated: boolean;
  message_preview: string;
  pdf_url: string;
}

export const ANATOMICAL_REGION_LABELS: Record<AnatomicalRegion, string> = {
  peritoneum: "Peritoneum",
  left_ovary: "Left ovary",
  right_ovary: "Right ovary",
  uterus: "Uterus",
  unknown: "Unclassified",
};

export const DISCLAIMER_TEXT =
  "AI output is an experimental assistive result and does not constitute a diagnosis.";
