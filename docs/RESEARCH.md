# Novelty & literature scan

**Purpose:** keep the pitch honest. Do not claim "first" or "novel" for anything listed here as already existing. Last updated 2026-09-24 from a web search pass — re-verify before finalizing the pitch, since this is a fast-moving area.

## Bottom line

**Single-image and even real-time video-level endometriosis lesion detection during actual laparoscopy already exist as published research and an active clinical trial.** Our differentiation cannot be "AI detects lesions in laparoscopic video" — that's already been done, including in real time, in a clinical setting. It has to be the layer *on top of* detection: turning a stream of per-frame detections into a deduplicated, tracked, procedure-level map with a second-look review workflow.

## What already exists (verify further before quoting numbers in a pitch)

| System/Paper | Input | Task | Output | Dataset | Video? | Tracking? | Mapping? | Explainability? |
|---|---|---|---|---|---|---|---|---|
| GLENDA baselines (Leibetseder et al., MMM 2020) | Laparoscopic frames | Binary classification, region annotation | Class label | GLENDA | No (frames) | No | No | Not reported |
| HAFF-Net (2025/2026, PMC) | Laparoscopic frames | Lesion detection | Bounding boxes, mAP | GLENDA lesion-detection subset (373 frames/102 cases) | No | No | No | Not primary focus |
| YOLOv8n / YOLOv9 / FasterRCNN comparisons (multiple 2025 papers) | Laparoscopic frames | Detection | Bounding boxes | GLENDA + custom datasets | Some use video-derived frames | Not typically | No | No |
| "Object Detection in Laparoscopic Surgery" (Diagnostics 2025, PMC12110204) | Custom dataset: 199 video sequences, 205,725 frames, 17,560 annotated | Detection | Bounding boxes | Custom (not GLENDA) | Yes | Not confirmed | No | No |
| "Initial Results in the Automatic Visual Recognition of Endometriosis Lesions by AI During Laparoscopy" (JMIG 2025, multicenter: France/Hungary/Brazil/Denmark, 112 patients) | Live laparoscopic video | Real-time lesion recognition | On-screen recognition | Custom multicenter | **Yes, real-time** | Not confirmed | Not confirmed | Not confirmed |
| "AI Based Real Time Detection of Endometriosis Lesions" (ClinicalTrials.gov NCT06873373) | Live laparoscopic video | Real-time detection | Not yet published | N/A (trial) | **Yes, real-time, clinical trial** | Unknown | Unknown | Unknown |
| "Systematic approach to standardizing visual appearance of endometriotic lesions for AI recognition" (PMC13394204) | Laparoscopic images | Standardization for AI training | Labeling protocol | Custom | No | No | No | N/A (methodology paper) |
| Scoping review, "AI in Endometriosis Imaging" (MDPI 2026) | Review | — | — | — | — | — | — | Notes the field broadly, useful for pitch context |

**Key takeaway to state plainly in the pitch:** we found no published system that combines (a) per-lesion tracking across frames to suppress duplicate counting, (b) aggregation into an anatomical/procedure-level map, and (c) a "second-look" human-review workflow framing, specifically for endometriosis. That combination — not the underlying detector — is the claimed contribution. State it as "we did not find X in our search," not "X does not exist."

## What this means for positioning

- Do NOT say: "first AI system to detect endometriosis in laparoscopic video" — false, contradicted by JMIG 2025 + NCT06873373.
- Do NOT say: "real-time" unless the actual inference pipeline is measured and is genuinely real-time — the clinical trial above sets a real bar.
- DO say: "Detection of endometriosis-like regions in laparoscopic imagery, including in real time, is an active and clinically-advancing research area. Our prototype explores a workflow layer — tracking, deduplication, and procedure-level mapping — that we did not find addressed in the papers we reviewed."
- Acknowledge current detection performance is modest even in recent work (e.g., HAFF-Net mAP@0.5 ≈ 0.29, recall ≈ 0.27 on GLENDA's lesion-detection subset) — do not imply our prototype will beat published numbers without actually measuring and reporting our own.

## Before the final pitch

- [ ] Re-run this search pass closer to demo day — this field is moving fast (multiple 2025/2026 papers already found).
- [ ] Check for any commercial products (surgical navigation companies, e.g. in the laparoscopy/endoscopy AI space) doing procedure-level mapping generally, even outside endometriosis.
- [ ] If time allows, skim the JMIG 2025 and HAFF-Net papers' full text (not just abstracts) for anything closer to our tracking/mapping idea than this table currently reflects.
