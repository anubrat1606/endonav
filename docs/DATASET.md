# Dataset: GLENDA

**Status:** Not yet downloaded into this environment as of repo creation (2026-09-24). This doc reflects verified information from the official source and dataset paper; re-verify anything load-bearing once the files are actually on disk — do not trust this doc over the real files.

## Source & license

- Official host: http://ftp.itec.aau.at/datasets/GLENDA/ (current: v1.5)
- Mirror: https://huggingface.co/datasets/MFreidank/glenda
- Paper: Leibetseder et al., "GLENDA: Gynecologic Laparoscopy Endometriosis Dataset," MMM 2020 — https://link.springer.com/chapter/10.1007/978-3-030-37734-2_36
- **License: CC BY-NC 4.0** — non-commercial, research-only, attribution required (cite the MMM 2020 paper). Do not commit raw dataset files to this repo (gitignored under `data/raw/`, `data/processed/`).
- Download requires agreeing to the license terms on the host page. No account/application process reported — this should be quick, but confirm on first actual download and report back if that's wrong.

## What's actually in it

Two downloadable variants:
- **Full dataset (~1.7GB):** all 25,682 frames from 138 laparoscopy video sequences.
- **GLENDA_MULTICOLOR (~21MB):** only the annotated frames, in MS COCO-style multi-colored pixel mask format. **Start here** — it's small, fast to iterate on, and is the only part with ground truth.

### Annotation format
**Pixel-level segmentation masks**, not bounding boxes and not simple frame-level labels. (A bounding box can be derived from a mask if a detector like YOLO is preferred over segmentation — see docs/PLAN.md.)

### Classes and the class imbalance problem

| Class | Annotations | Annotated frames | Sequences with class |
|---|---|---|---|
| Peritoneum | 402 | 203 | 73 |
| Ovary | 51 | 48 | 15 |
| Uterus | 14 | 8 | 5 |
| DIE (deep infiltrating endo.) | 53 | 43 | 18 |
| No pathology | 0 (by definition) | — | 27 sequences contain no-pathology frames |
| **Total** | **520** | **302 of 25,682** | **138** |

**Implications for the 4-day plan:**
- Only **302 of 25,682 frames (~1.2%)** have any ground-truth annotation at all. This is a small-data problem — do not expect a from-scratch segmentation network to generalize; transfer learning / heavy augmentation is mandatory, not optional.
- **Uterus (n=8 frames) and Ovary (n=48) are too sparse to train a reliable per-class detector.** Realistic MVP options, cheapest first:
  1. **Binary lesion vs. no-lesion** detection/segmentation (merge all 4 pathology classes into one "suspicious region" class) — most robust given the data volume.
  2. If time allows, split out **Peritoneum vs. DIE vs. "other"** (the two classes with usable frame counts), leaving Ovary/Uterus as "other/low-confidence."
  3. Full 4-class segmentation is a stretch goal only if the binary model is solid early on Day 2.
- 138 video sequences, frames grouped by sequence → **must split train/val/test by sequence (video), not by frame**, or risk leakage from near-duplicate adjacent frames (see docs/PLAN.md "Data leakage").

## Open questions to resolve on first real download (update this doc once confirmed)

- [ ] Exact directory/file naming convention inside the archive
- [ ] Whether sequence IDs / patient IDs are exposed in metadata (needed for the leakage-safe split)
- [ ] Image resolution and format (JPEG/PNG) consistency across sequences
- [ ] Whether any frame-level (non-pixel) labels exist for the ~25,380 unannotated frames (useful for a classification-only fallback if segmentation proves too hard)

## Fallback if GLENDA access is blocked

Do not burn hackathon time fighting access. If the official host or the Hugging Face mirror is unreachable/broken when someone actually tries to download:
1. Try the other of the two sources above.
2. If both fail, stop and flag it in the team channel immediately — do not silently substitute a different dataset or fabricate results "as if" GLENDA was used.
3. Only as a last resort, fall back to building the full app architecture against `data/samples/` placeholder frames, clearly labeled as simulated in the UI, while access is fixed in parallel.
