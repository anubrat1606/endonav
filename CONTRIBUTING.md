# Contributing to EndoNav

Two contributors, four days, one `main` branch that always has to work. These rules exist so we don't lose time to broken builds or merge conflicts under deadline pressure.

## Hard rules (enforced by GitHub, not just convention)

1. **Nobody pushes directly to `main`.** It is a protected branch. All changes land via pull request.
2. **Every PR needs 1 approval from the repo owner (@anubrat1606) before merge.** This is enforced by required reviews + CODEOWNERS — GitHub will not offer a merge button without it.
3. **Every PR must pass CI before it can merge** (lint + tests, backend and frontend). Required status checks are configured on `main`; a red check blocks the merge button.
4. **No force-push and no branch deletion on `main`.**
5. **PRs must be scoped to one task** from [docs/TASKS.md](docs/TASKS.md). Don't bundle unrelated changes — it makes review and revert both harder.
6. **Every PR needs a test or an explicit note why one isn't applicable** (e.g. pure UI copy change). Untested inference/training code is the #1 way this kind of project silently breaks.
7. **No secrets, API keys, or dataset files committed.** `.env` is gitignored; use `.env.example` for the shape of required config. If you leak a secret, rotate it immediately and say so in the PR.
8. **No fabricated results.** Do not commit metrics, screenshots, or claims describing a model that wasn't actually trained/evaluated as described. Simulated/demo data in the UI must be visibly labeled as such (see [docs/PLAN.md](docs/PLAN.md) §"Demo vs. real output").

## Branch naming

`<type>/<short-description>` — e.g. `feat/lesion-overlay`, `fix/video-decode-crash`, `data/glenda-split`.

Types: `feat`, `fix`, `data`, `docs`, `chore`, `refactor`.

## Commit messages

Short imperative summary line, wrap body at ~72 chars if you need more context. No need for a strict convention beyond that — clarity over ceremony.

## Workflow

```bash
git checkout main && git pull
git checkout -b feat/your-thing
# ... work, commit ...
git push -u origin feat/your-thing
gh pr create --fill
```

Then ping the other contributor / repo owner for review. Do not merge your own PR even if CI is green — that defeats rule #2.

## Local checks before opening a PR

Backend:
```bash
cd backend && ruff check . && pytest
```

Frontend:
```bash
cd frontend && npm run lint && npm run build
```

Run these locally — CI will catch it anyway, but a red CI run on a shared branch costs both of you time.

## Task board

See [docs/TASKS.md](docs/TASKS.md) for the current day-by-day split between contributors. Update it as tasks move, so both devices/agents stay in sync without duplicating work.
