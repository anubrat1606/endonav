# Next tasks — Rishika (2026-09-24, night before the event)

## Status update on your work

All three of your PRs are reviewed and merged into `main`:
- **#1** — pitch outline + judge Q&A prep docs
- **#2** — backend error messages surfaced, upload validation, stale copy fixes
- **#3** — FINAL_SPRINT status update + model metrics

The bug you found in PR #2 — `_run_real_inference` returning labeled DEMO DATA instead of a real
error on a bad/corrupt file — was real and is now fixed (`2b52125`). It's covered by new
deterministic tests in `backend/tests/test_predict.py` so it can't silently regress.

**Your blocked backend setup (Windows Application Control blocking venv `python.exe`)** is still
an open environment issue, not something I could fix from here since it's a policy on your managed
machine. Two ways around it, fastest first:
1. **WSL2** (Windows Subsystem for Linux) — if you can install it, run the backend inside a WSL
   Ubuntu shell instead of native Windows. Application Control policies are usually scoped to the
   native Windows filesystem/executables, not the WSL VM, so `python3.12`, venvs, `ruff`, `pytest`
   all typically work normally inside it. `cd` into the repo from `/mnt/c/...` or clone fresh
   inside the WSL filesystem (faster I/O) and run `./scripts/setup_env.sh` there.
2. **Ask IT for an allow-rule** for `python.exe` under your project's venv path specifically — slower, needs an admin ticket, probably not realistic tonight.

If neither is possible before the event, that's fine — your frontend-only verification is real
and valuable; just say so out loud if a judge asks who tested what.

## New: case workflow feature just landed

I built the "AI detects → doctor decides → patient is informed → follow-up is tracked" workflow
from the spec Anubrat shared — it's a new, optional layer on top of the existing detector, not a
replacement for anything that already works. Full design: [docs/CASE_WORKFLOW.md](CASE_WORKFLOW.md).
It's on branch `feat/case-workflow`, PR open, not yet merged to `main` — **needs your review before
merge** (branch protection requires it either way).

**New pages, if you want to click through them:** `/cases` (dashboard), `/cases/new` (create a
case), `/cases/[id]` (upload a scan, review each AI finding as confirm/edit/reject, generate a
patient PDF report, simulate sending it, set follow-up). Reuses the same design system components
you already know (`Button`, `UploadDropzone`, `OverlayImage`, `Disclaimer`, `DemoDataBadge`).

**P0 tonight, if you have time:**
- [ ] Review PR `feat/case-workflow` on GitHub — at minimum a skim: does the flow make sense as a
      demo? Any UI rough edges? You don't need the backend running to review the frontend code.
- [ ] If you *can* get the frontend running (you already can — `npm run dev`), click through the
      case workflow against a live backend (ask Anubrat to keep his running, or if WSL works, run
      your own). Note anything confusing for a first-time user, same as your PR #2 UI pass.
- [ ] Decide with Anubrat: does this belong in tomorrow's pitch/demo, or is it a "we also built
      this" mention? It's real and tested, but it's new — don't over-scope the live demo this late.

**P1 if time allows:**
- [ ] Everything still open from `docs/FINAL_SPRINT.md` §3 under your name: pitch deck itself
      (currently outline-only in `docs/PITCH_OUTLINE.md`), judge Q&A rehearsal out loud, mobile
      responsive check beyond what you already did.
- [ ] Joint rehearsal with Anubrat — full run-through, timed, per FINAL_SPRINT.md §3 "Both of
      you". This matters more than any new code at this point.

## Reminder — push/PR rules unchanged

Same as `CONTRIBUTING.md`: branch, PR, 1 approval, CI must pass, don't merge your own PR. If you
open anything tonight, scope it to one thing so it's fast to review under time pressure.
