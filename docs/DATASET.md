# Datasets: GLENDA + ENID

**Status: both downloaded and verified** (2026-09-24). Training now uses **both combined**
(`training/config.yaml`'s `dataset.sources`) — 533 images total (373 GLENDA + 160 ENID), rather
than GLENDA alone. Everything below is confirmed against the actual files, not paper/website
descriptions.

## GLENDA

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

## ENID

Same research group (ITEC, Alpen-Adria-Universität Klagenfurt) as GLENDA, same toolchain — same
filename/COCO conventions, which is why `training/prepare_dataset.py` could combine both with
minimal extra code (just per-source case-ID namespacing).

- Official host: http://ftp.itec.aau.at/datasets/ENID/
- Downloaded: `downloads/datasets/ENID_v1.0_dataset.zip` (**12.7MB**) — the annotated set — plus
  `downloads/splits/ENID_v1.0_split_80_10_10.zip` (official split, not currently used —
  `prepare_dataset.py` builds its own case-level split across both sources combined instead, for
  consistency with how GLENDA is handled).
- **License: CC BY-NC 4.0** — same terms as GLENDA. Not committed to this repo.
- A much larger "Tracked ENID" variant also exists (`ENID_v1.0_tracked.zip`, 973MB, 12,533 frames
  with temporal tracking data derived via kernelized correlation filters) — **not downloaded**,
  out of scope for now, but worth knowing about if real tracked-frame ground truth is ever needed
  to formally evaluate `inference/tracking.py` (right now that's only spot-verified on one
  synthetic clip, see `docs/EVALUATION.md`).

### Structure (confirmed) — same layout as GLENDA

```
data/raw/enid/dataset/ENID_v1.0_dataset/
  coco.json     # same format as GLENDA's
  frames/       # 160 JPEGs, 640x360, same c_<case>_v_(video_<id>.mp4)_f_<frame> naming
  annots/       # 160 PNGs
  labels.txt / colors.txt / config.json
```

### Why this matters beyond "more data"

ENID's single class, `6.1.1.5_Endo-Dots`, is small superficial endometriotic implant spots — a
visually distinct presentation from GLENDA's four classes (which lean toward larger, clearer
lesions). Combined with GLENDA for the binary task, this is genuinely complementary positive-class
diversity, not just more of the same images.

| Class | Images | Annotations |
|---|---|---|
| `6.1.1.5_Endo-Dots` | 160 | 358 |

**80 unique cases, 32 with more than one video** — same leakage consideration as GLENDA, same
fix (case-level split).

## Combined dataset (current default for training)

`training/config.yaml`'s `dataset.sources` lists both GLENDA and ENID; `prepare_dataset.py`
namespaces case IDs per-source (`glenda_14` vs `enid_14` — both datasets independently number
cases from ~1, so raw IDs collide) before doing one case-level split across the pooled set:

| Split | Cases | Images |
|---|---|---|
| train | 127 | 405 |
| val | 27 | 54 |
| test | 28 | 74 |
| **Total** | **182** | **533** |

Real comparison of a model trained on GLENDA-only vs. GLENDA+ENID, evaluated identically, is in
`docs/EVALUATION.md` — update that doc, not this one, once the combined-data training run finishes.

## Preprocessing

`training/prepare_dataset.py` (see repo) does the case-level split across all configured sources
and converts COCO bboxes into whatever format the trainer needs. Re-run it if the split logic or
source list changes — don't hand-edit split files.

## Fallback if GLENDA access is blocked

Already resolved for this download — kept for future reference. If the official host or mirror becomes unreachable later:
1. Try the other of the two sources above.
2. If both fail, stop and flag it immediately — don't silently substitute a different dataset or fabricate results "as if" GLENDA was used.
3. Last resort: build against `data/samples/` placeholder frames, clearly labeled as simulated in the UI.
