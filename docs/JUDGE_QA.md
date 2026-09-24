# Judge Q&A prep

Likely questions with honest answers, each grounded in a repo doc. Practise saying them out loud —
the point is that the honest answer is also the confident one. If a question isn't covered here,
the right answer is "we haven't measured that", not a guess.

Numbers are for the current model (GLENDA+ENID); see [docs/EVALUATION.md](EVALUATION.md).

---

**Q: How accurate is it?**
On our held-out test split it reaches precision 0.457, recall 0.297, mAP@0.5 0.244. In plain terms: it
misses roughly 7 in 10 real lesions in that test set, and over half of the boxes it raises are false
positives. That is in line with the published range on this dataset (HAFF-Net reports mAP@0.5
≈ 0.29, recall ≈ 0.27). That's why we frame outputs as *candidate regions for clinician review*, not
detections to rely on. *(EVALUATION.md)*

**Q: Is it clinically validated?**
No. It's a student research prototype, not a medical device, and it was never evaluated on patients
or in a clinical workflow. Every screen carries the disclaimer that AI output is experimental and not
a diagnosis. *(README.md, PLAN.md "Medical framing rules")*

**Q: Why isn't it real-time?**
Real-time detection during surgery is already published (JMIG 2025) and in a clinical trial
(NCT06873373) — we're not competing there. Our `/live` page samples one frame every 400 ms, sends it
to the detector, and shows the measured round-trip latency on screen. We call that near-real-time,
frame-sampled, and we don't claim more. The `/procedure-map` flow is explicitly offline analysis.
*(RESEARCH.md, PLAN.md "Honest framing")*

**Q: What's new here, if detection already exists?**
We don't claim a new detector. In the papers we reviewed we did *not find* a system that combines
tracking a region across frames (so it's counted once), rolling those into a procedure-level map, and
a second-look review framing for endometriosis. That workflow layer is the contribution. We phrase it
as "we did not find", not "does not exist". *(RESEARCH.md)*

**Q: Is the demo video real surgical footage?**
No — and we say so. GLENDA distributes individual frames, not raw video. The demo clip is a real
GLENDA frame run through the real detector and real tracker, with **simulated** camera pan/zoom
standing in for motion. It shows the tracking/dedup mechanism works (20 raw detections → 1 distinct
region); it is not evidence about performance on real procedures. *(PLAN.md Day 3, EVALUATION.md)*

**Q: How well does the tracking work?**
We've verified the mechanism on one clip (20 detections correctly collapsed to 1 track). We have no
tracking accuracy metric — there's no ground-truth track annotation for it — so we don't quote one.
A larger tracked dataset (Tracked ENID, 12,533 frames) exists and is the obvious next step for
evaluating it properly. *(EVALUATION.md, DATASET.md)*

**Q: Does it generalise to other hospitals?**
Not yet. On real open-access surgical video from a different institution and camera, it produced zero
detections above our threshold (raw confidences ~0.02–0.09). GLENDA and ENID come from one research
group's data, so this is a domain-shift problem, and adding ENID did not fix it. The fix is more
diverse multi-institution data, not a different model. *(EVALUATION.md "Real-world domain shift")*

**Q: What's the false-positive rate on healthy tissue?**
Unmeasured. Both training and evaluation use only images that contain a lesion; we haven't
incorporated the 867 MB no-pathology set yet. For a second-look tool that is a real gap and we list it
as a limitation. *(EVALUATION.md "Known gaps", DATASET.md)*

**Q: Why so little data / why a small model?**
The public annotated set is small: 373 GLENDA + 160 ENID images (533 total, 182 cases). With that,
fine-tuning a small pretrained model (YOLOv8n) is the sensible approach; we did not train from
scratch. Training longer made results worse on this data (60 epochs vs 30), and adding ENID's
different lesion type helped — so data, not model size, is the bottleneck. *(DATASET.md, models/README.md)*

**Q: Why binary instead of classifying lesion types?**
Some classes are far too sparse (Uterus 16 images, Ovary 53 in GLENDA) for a reliable per-class model.
The app reports anatomical region as "unknown" rather than guessing. *(DATASET.md, models/README.md)*

**Q: You said the new model is better, but one number went down. Explain.**
On the original GLENDA-only benchmark the new model is better on all four metrics. On the full
combined test set the old model scores higher mAP@0.5 (0.325 vs 0.277), but that set now includes
ENID's "Endo-Dots" class which the old model cannot detect at all — so it's a harder, broader task,
not a like-for-like comparison. We report both. *(models/README.md)*

**Q: How did you prevent train/test leakage?**
We split by case (patient), not by frame or video, because 54 of GLENDA's 102 cases have multiple
videos and would leak otherwise; case IDs are namespaced per dataset so GLENDA and ENID don't
collide. *(DATASET.md)*

**Q: Can this be commercialised?**
Not as built: both datasets are CC BY-NC 4.0 (non-commercial, attribution required), and the
checkpoint inherits that restriction. Code is MIT, but the trained model is research-only. *(README.md,
models/README.md)*

**Q: What would you do next?**
Multi-institution data for domain shift; add true negatives and measure the false-positive rate; use
tracked data to evaluate the tracker; explainability (Grad-CAM) as a stretch. *(EVALUATION.md,
DATASET.md, PLAN.md)*

---

## Questions we can't answer yet — don't improvise
- Prevalence / diagnostic-delay statistics for endometriosis: **not in our docs**; don't quote any
  number unless it has been sourced and added to `docs/RESEARCH.md`.
- Anything about clinician user testing, workflow time savings, or patient outcomes: never measured.
- Comparison with commercial surgical-AI products: RESEARCH.md lists that check as still open.

## Status
- **Done:** drafted from current repo docs.
- **Not done:** rehearsal out loud with the team; Q&A for the final deck (depends on the literature
  re-check owned by @anubrat1606).
