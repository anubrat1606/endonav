# Final Sprint — event is tomorrow (2026-09-25)

This supersedes the day-by-day pacing in `docs/PLAN.md` (Days 1–3 are done, ahead of schedule — see status below). This doc is the actual plan for the remaining hours: what's left, split between the two of you, with the ground rules restated in full so there's no ambiguity under time pressure.

**Read this whole doc before touching anything** — it's short. Then go straight to your section.

---

## 0. Blocking — do this first, right now

**@rishikadhakate has not accepted the GitHub invite yet.** Nothing else in her track can start until she does.
→ **@anubrat1606:** ping her right now, outside GitHub (text/call), and confirm she's accepted before assigning anything below.

---

## 1. Where the project actually stands

Everything below is real, tested, and pushed to `main` — not aspirational:

| Piece | Status |
|---|---|
| Dataset (GLENDA, case-level split) | ✅ done, `docs/DATASET.md` |
| Baseline model trained + evaluated | ✅ done, real metrics in `docs/EVALUATION.md` (current GLENDA+ENID model: mAP@0.5 0.244, recall 0.297 — in line with published work; the older GLENDA-only model was 0.222 / 0.279) |
| `/predict` (single image) | ✅ wired end-to-end, verified live in browser |
| `/procedure-summary` (video → tracking → map) | ✅ wired end-to-end, verified live in browser |
| Frontend (landing, analyze, procedure map) | ✅ built, real upload flows, visual evidence (boxes on real frames) shown for both single images and tracked regions |
| CI (`build`, `test`, `lint`) | ✅ all green, required on `main` |
| Pitch deck | ❌ not started |
| Fallback demo recording | ❌ not started |
| Full rehearsal | ❌ not done |
| Mobile/responsive check | 🟡 partial — no horizontal overflow at 375px on all four pages (checked by Rishika, frontend only, no backend); header nav wraps to two lines; result screens not checked on mobile |
| Judge Q&A prep | ❌ not done |

The hard engineering work is done. What's left is presentation, verification, and risk mitigation — the stuff that actually determines how tomorrow goes.

---

## 2. Ground rules — push and PR (same as before, restated here so it's in one place)

These are enforced by GitHub branch protection on `main`, not just written policy — you cannot bypass them (only the repo owner/admin can, and shouldn't except in a genuine emergency tonight):

1. **No direct push to `main`.** Branch, then PR: `git checkout -b feat/your-thing`, commit, `git push -u origin feat/your-thing`, `gh pr create --fill`.
2. **Every PR needs 1 approval before merge**, from the other person (code owner review required — GitHub won't show a merge button without it).
3. **Every PR must pass CI** — `build` (frontend), `test` (backend), `lint` (ML code). A red check blocks merge. Run the relevant check locally before opening the PR so you're not waiting on CI to find out:
   - Backend: `cd backend && source .venv/bin/activate && ruff check . && pytest -q`
   - Frontend: `cd frontend && npm run lint && npm run build`
   - ML: `source training/.venv/bin/activate && ruff check training/ inference/ scripts/`
4. **No force-push, no deleting `main`.**
5. **Don't merge your own PR**, even if CI is green — get the other person to look at it. Tonight, with a deadline, "look at it" can be a 2-minute skim, not a formal review — but it still has to happen.
6. **Scope PRs to one thing.** Tonight especially, a giant mixed PR is harder to review fast and harder to revert if something's wrong.
7. **No fabricated results, no unlabeled demo data, no medical-framing violations** ("diagnosis", "clinically validated", "real-time" unless measured) — see `CONTRIBUTING.md` and `docs/PLAN.md` "Medical framing rules" for the full list. This matters more, not less, under deadline pressure — a judge catching an overclaim is worse than a rough edge.

**Tonight-specific addition:** if you hit a merge conflict or a blocking review and the clock is a real problem, say so in the PR and ping the other person directly — don't sit on it. A 10-minute delay flagged immediately is fine; a silent 2-hour stall is not.

---

## 3. Task division

Split by what each of you has been doing, not by rigid track — adjust between yourselves if one of you finishes early.

### @anubrat1606 — verification, demo robustness, ML/pitch content

**P0 (must do tonight):**
- [ ] Confirm Rishika's onboarded (§0)
- [ ] Full manual click-through of every screen, on the actual device you'll demo from: landing → analyze (upload a real image) → procedure map (upload the demo clip). Confirm the visual-evidence boxes render correctly (this was just added — see recent commits).
- [ ] Try at least 2–3 different real test images/clips (sent to you earlier) to make sure results aren't a one-off fluke.
- [ ] Try an intentionally bad input (upload a non-image file, an empty file, a huge image) — confirm the app fails gracefully with a real error message, not a crash or a blank screen.
- [ ] Record the fallback demo video **now, while everything is known-good**: screen-record the full flow (landing → analyze → procedure map with visible boxes) in case live inference fails on stage. 2–3 minutes, no narration needed yet.
- [ ] Re-run `docs/RESEARCH.md`'s literature check one more time (docs/PLAN.md §"Before the final pitch") — five minutes, catches anything published in the last few days.
- [ ] Draft the technical/evaluation slides content: architecture diagram (already in `docs/ARCHITECTURE.md`, just needs turning into a slide), real evaluation numbers (`docs/EVALUATION.md`), limitations slide (small dataset, no true negatives yet, sparse anatomical classification, synthetic camera motion in the demo clip — see `docs/PLAN.md` Day 3 honesty note).

**P1 (do if time allows):**
- [ ] Mobile/responsive check — open the app at phone width, confirm nothing breaks
- [ ] Skim the two closest papers (JMIG 2025, HAFF-Net) beyond the abstract, per `docs/RESEARCH.md`'s to-do

### @rishikadhakate — pitch narrative, UI polish, rehearsal

**P0 (must do tonight, once onboarded):**
- [ ] `git clone`, run `./scripts/setup_env.sh`, confirm you can get the app running locally end-to-end. If anything in setup breaks for you, that's a real bug — open a PR fixing the docs/script, don't just work around it silently.
  - **Status (Rishika, 2026-09-24): partial, backend BLOCKED.** Cloned; frontend `npm install` / `npm run lint` / `npm run build` all pass on Windows. The backend could **not** be set up on this machine: `setup_env.sh` is bash-only and `python3.12` isn't on PATH on Windows, so I used `uv` to get Python 3.12 — but Windows Application Control on this (managed) machine blocks every venv `python.exe` ("An Application Control policy has blocked this file"), so `ruff`, `pytest`, the backend, and the inference server were **not run**. Nothing was worked around. Still needs: someone with an unrestricted machine to confirm the backend setup path, or an IT allow-rule. `setup_env.sh` itself is untested on Windows/Git Bash.
- [x] Read `CONTRIBUTING.md` and `frontend/DESIGN.md` once, fully.
- [ ] Own the pitch deck structure (`docs/PLAN.md` §33 has the slide-by-slide outline: problem → existing limitation → existing AI → our gap → solution → demo → architecture → evaluation → limitations → future). Pull the honest content from `docs/RESEARCH.md`, `docs/EVALUATION.md`, and `docs/PLAN.md` rather than writing new claims — if something isn't in those docs, it's not verified, don't put it in the deck.
  - **Status: outline only — the deck itself is NOT built.** `docs/PITCH_OUTLINE.md` (PR #1) has slide-by-slide content for slides 2–10, all cited to repo docs, plus a numbers cheat-sheet. Slide 1 (problem) has **no** prevalence/diagnostic-delay stats because none exist in our docs — needs a sourced citation. Slides 3–4 may change after the literature re-check.
- [ ] UI final pass: click through as a first-time user would, note anything confusing or rough. Small copy/spacing fixes → your own PR; anything structural → flag to @anubrat1606 first.
  - **Status: partial (PR #2).** Fixed: backend error messages now shown instead of bare status codes, dropped wrong-type/empty files rejected inline, stale "GLENDA dataset" copy, stale `/live` boxes on seek. Verified in the browser against a mock that returns errors only. **Not done:** a real click-through of `/analyze`, `/procedure-map`, `/live` against the live backend + model (blocked, see above). Structural note for review: at 375px the header nav wraps to two lines. Backend note: `/predict` silently falls back to a labeled DEMO result if inference errors on a bad/non-image file — see PR #2.

**P1 (do if time allows):**
- [ ] Prepare 2–3 likely judge questions and honest answers (e.g. "why isn't this real-time," "how accurate is it," "is this validated" — the honest answers are already in `docs/PLAN.md` and `docs/RESEARCH.md`, practice saying them out loud)
  - **Status: drafted, not rehearsed.** `docs/JUDGE_QA.md` (PR #1) has 14 questions with honest answers cited to repo docs. Not yet practised out loud.

### Both of you — before the event

- [ ] **Joint rehearsal**, full run-through, out loud, at least once. Time it.
- [ ] Confirm the fallback video plays on the actual presentation machine (not just the laptop it was recorded on).
- [ ] Agree who says what — don't both reach for the keyboard at the same moment on stage.
- [ ] Final go/no-go check (§4) together, at the end.

---

## 4. Go/no-go checklist (run through together, right before the event)

- [ ] `main` builds and runs from a clean clone on the machine you're demoing from
- [ ] All three CI checks green on the latest `main` commit
- [ ] Live demo works: analyze + procedure map, tested in the last hour
- [ ] Fallback video recorded and plays on the demo machine
- [ ] Pitch deck has no claim that isn't backed by `docs/RESEARCH.md` or `docs/EVALUATION.md`
- [ ] Both of you know the honest answer to "how accurate is this" and "is this real-time"

If any of these is unchecked with under an hour to go, that's the thing to fix — not new features.
