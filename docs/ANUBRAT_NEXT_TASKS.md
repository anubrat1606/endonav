# Next tasks — Anubrat (2026-09-24, night before the event)

## What just happened

Reviewed and merged Rishika's three PRs (#1 pitch/QA docs, #2 UI polish + upload validation, #3
FINAL_SPRINT status). Fixed the real bug she found in PR #2 but couldn't fix herself (Windows
Application Control blocks her venv Python — see `docs/RISHIKA_NEXT_TASKS.md` for the workaround
suggested to her): `_run_real_inference` was swallowing real backend errors as labeled demo data
instead of surfacing them. Also fixed the root cause of the CI-blocking pattern that forced the
`--admin` merge on PR #2 (path-filtered `pull_request` triggers meant `test`/`lint` never ran on
frontend-only PRs — removed the filters).

Then built the case workflow from the spec you shared ("AI detects → doctor decides → patient is
informed → follow-up is tracked"). It's additive — nothing that already worked was touched or is
at risk. Full write-up: [docs/CASE_WORKFLOW.md](CASE_WORKFLOW.md). It's on branch
`feat/case-workflow`, PR open (needs Rishika's or your review — see note below), not yet on `main`.

## P0 tonight

- [ ] **Review and merge (or ask Rishika to) `feat/case-workflow`.** Branch protection requires 1
      approval — you can't approve your own PR if you're the one who effectively directed the
      build; get Rishika to at least skim it, or review it yourself if she's still blocked on
      environment setup. Local verification already done: backend 17/17 tests pass, `ruff` clean;
      frontend lint + build clean; full manual end-to-end run through the actual browser UI with
      the real model (not just demo fallback) — case created, real detection, doctor
      edit-and-confirm, PDF generated and verified, simulated send, follow-up saved.
- [ ] **Decide whether the case workflow appears in tomorrow's live demo or pitch**, and how much.
      It's real and tested, but everything else in `docs/FINAL_SPRINT.md` was already
      demo-rehearsed and this wasn't. Options, roughly ordered by risk: (a) don't demo it live,
      just mention it exists as a designed extension; (b) show 1–2 screenshots in the deck; (c)
      do a short live click-through as a bonus after the core demo. Pick based on how comfortable
      you and Rishika feel with it after your own click-through, not on how much was built.
- [ ] Everything still open under your name in `docs/FINAL_SPRINT.md` §3 (that doc was written
      before tonight's work, so re-check what's still actually pending): full manual click-through
      of every screen on the real demo device, testing 2–3 different real images/clips, testing
      bad-input handling end-to-end, recording the fallback demo video, the literature re-check,
      and the technical/evaluation slide content.
- [ ] If you demo the case workflow: remember the database is local-only and currently empty on a
      fresh clone/restart (`backend/data/` is gitignored, correctly — this is a hackathon
      prototype, not real patient storage). Create your demo case(s) fresh, don't rely on stale
      state from tonight's testing.

## P1 if time allows

- [ ] Mobile/responsive check on the three new `/cases*` pages specifically — they weren't part of
      Rishika's original mobile pass since they didn't exist yet.
- [ ] `docs/RESEARCH.md` literature re-check (5 minutes, catches anything published in the last
      few days) — still open per FINAL_SPRINT.md.

## Both of you, before the event

- [ ] Joint rehearsal, full run-through, out loud, timed — per `docs/FINAL_SPRINT.md` §3 and §4
      go/no-go checklist. This is the highest-leverage thing left; don't let new code tonight
      crowd it out.
- [ ] Run the §4 go/no-go checklist together at the end, including the new CI check: confirm
      `feat/case-workflow`'s merge didn't break anything on `main` (all three CI checks green on
      the latest `main` commit, not just on the feature branch).
