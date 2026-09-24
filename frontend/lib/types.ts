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

export const ANATOMICAL_REGION_LABELS: Record<AnatomicalRegion, string> = {
  peritoneum: "Peritoneum",
  left_ovary: "Left ovary",
  right_ovary: "Right ovary",
  uterus: "Uterus",
  unknown: "Unclassified",
};

export const DISCLAIMER_TEXT =
  "AI output is an experimental assistive result and does not constitute a diagnosis.";
