# Real surgical footage (gitignored — not committed, see root `.gitignore`)

## Source

Mangeshikar A, Youssef Y, Sheth H, Mangeshikar P, Moawad G. "Transvaginal Natural Orifice
Specimen Extraction: A 10-step Approach for Laparoscopic Excision of Deep Endometriosis
Infiltrating the Rectosigmoid." *Gynecol Minim Invasive Ther.* 2024 Feb 23;13(1):62-63.
doi: 10.4103/gmit.gmit_52_23. PMCID: PMC10936720.

https://pmc.ncbi.nlm.nih.gov/articles/PMC10936720/

**License: CC BY-NC-SA 4.0** (non-commercial, share-alike, attribution required) — verified on
the article page before downloading. Compatible with this project's non-commercial research use;
do not redistribute publicly without the same attribution + share-alike terms, and don't commit
it to git (large binary, and best kept out of a public/shared repo regardless of license).

Patient consent for use of surgical footage/images was obtained per the paper (see "Declaration
of patient consent" in the article).

## Files

- `die_rectosigmoid_excision.mp4` — full original video (29.6MB, ~217s, HEVC — **not
  browser-playable**, Chrome doesn't support HEVC decode). Downloaded via a real browser session
  (the PMC video CDN gates direct `curl` downloads behind a client-side proof-of-work + bot check
  that only resolves in an actual browser).
- `die_excision_clip.mp4` — a 30s segment (70s-100s into the original), re-encoded to H.264
  (`avc1`) for browser compatibility. **Use this one**, not the original, for anything that plays
  in `<video>` (the `/live` page, browser testing). The first ~65s of the original is title/MRI/
  methods slides, not surgical footage — confirmed by sampling frames across the full video
  before picking this window.

## Important: this is NOT a training dataset

No lesion annotations exist for this footage — it's raw case-report video, not GLENDA. It cannot
be used to fine-tune or evaluate detection accuracy in any rigorous sense. Use it for:
- Real demo content (replaces/supplements the synthetic camera-pan clip for `/live` and
  `/procedure-map` — see `scripts/make_demo_clip.py` and `docs/PLAN.md` Day 3 for why a synthetic
  clip existed in the first place: GLENDA has no raw video).
- Understanding what real laparoscopic footage actually looks like.

## Honest finding from testing our model on it (2026-09-24)

Ran `models/glenda_binary_yolov8n.pt` on frames sampled across `die_excision_clip.mp4`:
**zero detections above the 0.25 confidence threshold on every sampled frame.** Lowering the
threshold to 0.01 shows the model isn't blind — raw confidences cluster around 0.02-0.09, well
below anything we'd act on, not literally zero. This is a genuine, expected **domain-shift**
result: this video is a different institution, camera system (Karl Storz / Covidien
instruments), and color/lighting profile than anything in GLENDA, which our model was trained
and evaluated on exclusively.

**This is a real limitation, not a bug, and it belongs in the pitch's limitations slide, not
hidden.** It's also a fair, honest answer to "does this generalize to other hospitals' footage":
no, not currently — the fix is more diverse training data across institutions/camera systems, not
something a UI or prompt change can paper over. See `docs/EVALUATION.md`.
