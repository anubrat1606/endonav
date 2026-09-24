# Dataset: GLENDA

**Status: downloaded and verified** (2026-09-24) — `data/raw/glenda_v1.5_classes/` (annotated subset, `Glenda_v1.5_classes.zip`). Everything below is confirmed against the actual files, not the paper/website description — this supersedes the pre-download version of this doc.

## Source & license

- Official host: http://ftp.itec.aau.at/datasets/GLENDA/ — the real download links are under `/downloads/`, not obvious from the page nav:
  - `downloads/Glenda_v1.5_classes.zip` (**28MB** — the annotated subset, what we use) ✅ downloaded
  - `downloads/GLENDA_v1.5_no_pathology.zip` (**867MB** — negative/no-pathology frames; not downloaded, too big to need yet)
  - v1.0 equivalents also exist (`downloads/GLENDA_v1.0.zip` full set, `downloads/GLENDA_v1.0_no_segments_multicolor.zip`) — **use v1.5**, it's current.
- Mirror: https://huggingface.co/datasets/MFreidank/glenda (untested — v1.5 direct download worked fine after a couple of retries for a flaky connection, didn't need it)
- Paper: Leibetseder et al., "GLENDA: Gynecologic Laparoscopy Endometriosis Dataset," MMM 2020
- **License: CC BY-NC 4.0** — non-commercial, research-only, attribution required. Not committed to this repo (`data/` is gitignored).
- No account/application needed — plain HTTP download after accepting terms on the page.

## Real structure (confirmed)

```
data/raw/glenda_v1.5_classes/Glenda_v1.5_classes/
  coco.json              # MS COCO format: images, categories, annotations (bbox + polygon)
  frames/                # 373 JPEGs, 640x360, filename encodes case/video/frame
  annots/                # 373 PNGs, colored segmentation masks (colors.txt maps color -> class)
  labels.txt             # background + 4 pathology classes
  colors.txt             # RGB per class, indexes match labels.txt
  config.json            # points at the above files
  statistics_overall.csv # per-class image/annotation counts
  split_vis/coco.html    # a COCO-format viewer, NOT a train/val/test split
```

**No official train/val/test split is provided** — we build our own (see below).

### Filenames encode the grouping we need

`c_<case>_v_(video_<video_id>.mp4)_f_<frame>.jpg` — e.g. `c_100_v_(video_3062.mp4)_f_1458.jpg`.

- `c_<N>` = **case/patient ID** — confirmed **102 unique cases**, matching the "102 surgical cases" figure cited in recent published work on this exact subset (HAFF-Net, PMC13443134) — good cross-check that this is the same data.
- `v_(video_N.mp4)` = video within that case — **205 unique videos**.
- **54 of the 102 cases have more than one video.** This means splitting by video alone is not enough to prevent leakage — **split by case ID, not by video ID.** Two videos from the same case are very likely the same patient/procedure filmed at different points, so they must land on the same side of the split.

### Annotation format

The `coco.json` already has both **polygon segmentation** and a derived **`bbox`** field (pixel `[x, y, w, h]`) per annotation — no need to parse the mask PNGs by hand, the COCO json is the easier and authoritative source.

### Real counts (v1.5, supersedes the earlier v1.0-sourced estimate in this doc)

| Class | Images | Annotations |
|---|---|---|
| `6.1.1.1_Endo-Peritoneum` | 253 | 489 |
| `6.1.1.2_Endo-Ovar` | 53 | 54 |
| `6.1.1.3_Endo-TIE` (deep infiltrating endo.) | 51 | 59 |
| `6.1.1.4_Endo-Uterus` | 16 | 26 |
| **Total** | **373** | **628** |

(A few images carry more than one annotation, hence annotations > images per class in places.)

**Confirms the plan in docs/PLAN.md:** Uterus (16 images) and Ovary (53 images) are too sparse for a reliable per-class model — binary (lesion vs. no-lesion) is the right MVP target. 373 total annotated images, split by case (not frame), is a small but workable transfer-learning dataset.

### No-pathology / negative examples

Not downloaded yet — `GLENDA_v1.5_no_pathology.zip` is 867MB. For a binary detector we likely want some true negatives; pull a sampled subset of that (not the whole 867MB) once the positive-class pipeline is working, rather than downloading it all upfront.

## Preprocessing

`training/prepare_dataset.py` (see repo) does the case-level split and converts COCO bboxes into whatever format the trainer needs. Re-run it if the split logic changes — don't hand-edit split files.

## Fallback if GLENDA access is blocked

Already resolved for this download — kept for future reference. If the official host or mirror becomes unreachable later:
1. Try the other of the two sources above.
2. If both fail, stop and flag it immediately — don't silently substitute a different dataset or fabricate results "as if" GLENDA was used.
3. Last resort: build against `data/samples/` placeholder frames, clearly labeled as simulated in the UI.
