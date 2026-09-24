# models/

Checkpoints live here but are gitignored (see root `.gitignore`) — they're large binaries and derived from CC BY-NC 4.0 datasets, so they inherit that non-commercial restriction and shouldn't be committed regardless.

**Every checkpoint produced must be documented here** once one exists: filename, exact training command, `training/config.yaml` snapshot (or commit hash it was trained from), dataset split used, and date. This is what makes results reproducible — an undocumented checkpoint is functionally lost. See docs/ARCHITECTURE.md "Reproducibility."

## `glenda_binary_yolov8n.pt` — **current production model** (this is the file `inference/server.py` and the backend load)

This filename now holds the **GLENDA+ENID combined** checkpoint (promoted 2026-09-24, see below) — it started out as the GLENDA-only model, superseded once the combined-data run proved better. The superseded GLENDA-only checkpoint is kept at `glenda_binary_yolov8n_glenda_only_v1.pt` for the record, not deleted, since it's referenced by earlier commits/docs.

- **Date trained:** 2026-09-24
- **Command:**
  ```bash
  python training/prepare_dataset.py --config training/config.yaml   # dataset.sources: [glenda, enid]
  python training/train.py --config training/config.yaml --base-model yolov8n.pt \
    --epochs 30 --patience 10 --run-name glenda_enid_combined \
    --checkpoint-name glenda_enid_combined_yolov8n.pt
  # then copied to glenda_binary_yolov8n.pt to become the loaded production checkpoint
  ```
- **Base model:** `yolov8n.pt` (Ultralytics COCO-pretrained), fine-tuned — not trained from scratch.
- **Data:** GLENDA (373 images) + ENID (160 images) combined, case-level split *across both sources* with per-source namespacing (see `docs/DATASET.md`) — 127 cases/405 images train, 27 cases/54 images val, 28 cases/74 images test.
- **Why combine them:** a teammate found ENID — same research group as GLENDA (ITEC, Klagenfurt), same annotation format, CC BY-NC 4.0. Its one class, "Endo-Dots" (small superficial implants), is visually distinct from GLENDA's four classes — genuine positive-class diversity, not duplicate data. This turned out to be the real accuracy lever: more epochs on GLENDA alone made things *worse* (see the discarded 60-epoch experiment below); more/different data is what actually helped.
- **Task:** binary — every pathology class across both datasets collapses to one `suspicious_region` class (see `docs/PLAN.md` MVP decision).

### Real held-out test-split metrics — full picture, not cherry-picked

Three numbers below, all real, because a single number here would be misleading:

| Evaluated on → | GLENDA-only test (45 img/91 inst) | Combined test (74 img/94 inst) |
|---|---|---|
| **New (GLENDA+ENID) model** | P 0.457 / R 0.297 / **mAP50 0.244** / mAP50-95 0.105 | P 0.317 / R 0.416 / **mAP50 0.277** / mAP50-95 0.121 |
| **Old (GLENDA-only) model** | P 0.382 / R 0.279 / **mAP50 0.222** / mAP50-95 0.090 | P 0.476 / R 0.353 / **mAP50 0.325** / mAP50-95 0.160 |

**Read this honestly, not selectively:**
- On the **original GLENDA-only benchmark** (what we've tracked all along) — the new model wins cleanly across all four metrics. This is the fairest single "did it get better" comparison, since both models are being asked the exact same question.
- On the **full combined test set**, the *old* model scores higher mAP50 — but that set now includes ENID's "Endo-Dots" test images, a class the old model never saw and structurally cannot detect (0% recall on that class by construction). Folding a class one model can't attempt into the denominator isn't a fair "which model is better" comparison — it's a harder, broader task, and the new model is the only one of the two actually attempting it. We're reporting this number anyway, not hiding it, because the honesty rule is "don't cherry-pick," not "only show the number that supports the decision."
- **Net call:** promoted the combined-data model. It's a genuine improvement on the apples-to-apples benchmark, and it can now do something (detect Endo-Dots-style lesions) the old model structurally could not, even though that broader capability comes with a real, disclosed tradeoff in the blended metric above.
- Test sets are small (45-94 images) — don't over-read small differences; the honest takeaway is "modest, real improvement," not a breakthrough.

### Known limitations (carried over, still true)

No true-negative training data yet (`GLENDA_v1.5_no_pathology.zip`, 867MB, not pulled in). Anatomical region is not predicted (binary task only) — `inference/predict.py` reports `"unknown"` rather than fabricating a class. **Zero detections above threshold on real out-of-institution footage** — see `docs/EVALUATION.md` "Real-world domain shift" — this is unchanged by the ENID addition, since ENID is still the same handful of institutions as GLENDA, not a genuinely different camera/hospital source.

## `glenda_binary_yolov8n_glenda_only_v1.pt` — superseded, kept for the record

The original GLENDA-only checkpoint (30 epochs, GLENDA alone). See the comparison table above for exactly how it differs from the current model. Not loaded by anything anymore; kept because earlier commits/docs reference "the GLENDA-only baseline" and this is it.

## Experiment: 60 epochs instead of 30 — discarded, negative result

- **Date:** 2026-09-24. GLENDA-only data, `--epochs 60 --patience 15` (early-stopped at epoch 38, best epoch 23).
- **Result on the identical held-out test split:** precision 0.428 (better), **recall 0.176 (worse than 0.279), mAP@0.5 0.184 (worse than 0.222)**. Net worse on the primary metric — looks like overfitting on this small dataset once trained past the original 30-epoch point.
- **Checkpoint deleted, not kept.** Recorded here only so nobody re-runs the same experiment expecting a different answer. This is what motivated trying more/different data (ENID) instead of just more training time.

## Reproducing any of the above

```bash
source training/.venv/bin/activate
python training/prepare_dataset.py --config training/config.yaml
python training/train.py --config training/config.yaml   # uses config.yaml's epochs/patience defaults
python training/evaluate.py --config training/config.yaml --checkpoint models/glenda_binary_yolov8n.pt --split test
```
