# Frontend design system

**v2 (2026-09-24)** — full redesign, replacing the v1 system (generic teal SaaS look, flagged
during review as reading like a templated AI-generated landing page). This version aims for
"serious clinical research tool," not "startup product." Read this before touching any page —
consistency matters more than any individual choice here.

## Direction

Think medical journal / research institution internal tool, not consumer health app. Concretely:
asymmetric layouts over centered-hero-with-3-cards, an editorial serif for headings against a
clean grotesk body, a muted deep-teal palette on a warm paper background (not bright/neon), and
**real data wherever possible** — the landing page's hero image is an actual model output on a
held-out test frame, and its stats strip pulls live from `GET /model-info`, not hardcoded copy.
If you're adding a new section and reaching for a generic 3-icon-card row, stop and think of a
layout that reflects the actual content instead.

## Colors

Defined as CSS custom properties in `app/globals.css` (light + dark, via `prefers-color-scheme`)
— **always reference the variable, never hardcode a hex value in a component.**

| Token | Light | Role |
|---|---|---|
| `--color-primary` | `#0E5C56` (deep teal) | Primary actions, links, focus ring, active nav |
| `--color-secondary` | `#2A8C7F` | Sparingly — secondary accents only |
| `--color-accent` | `#4B7F52` (muted sage) | Reserved for semantic "positive/flagged" use |
| `--color-background` | `#FAF9F6` (warm paper) | Page background — **not** pure white |
| `--color-foreground` | `#1E2523` | Body text |
| `--color-foreground-muted` | `#5B6461` | Secondary text — use this, not `/70` opacity hacks |
| `--color-card` | `#FFFFFF` | Card surfaces (distinct from page background) |
| `--color-muted` | `#F1EFE9` | Section backgrounds (stats strip, quote block) |
| `--color-border` / `--color-border-strong` | `#E3E0D7` / `#C9C5B8` | Hairlines vs. more visible dividers |
| `--color-destructive` | `#B3261E` | Errors only |
| `--shadow-card` | — | Use for elevated cards (hero image frame); don't hand-roll box-shadow values |

Dark mode variants are defined alongside each token in `globals.css` — check both before
shipping a new component (`resize_window` with `colorScheme` in the browser tool, or just toggle
system dark mode).

## Typography

- **Headings (`h1`–`h4`):** Newsreader, incl. italic — applied automatically via the `h1,h2,h3,h4`
  selector in `globals.css`, you don't need a font class on heading tags. Use `<em>` for the
  italic emphasis treatment seen in the hero ("not just a *frame*").
- **Body:** Inter (400–700)
- Both loaded via `next/font/google` in `app/layout.tsx`, exposed as `--font-heading` /
  `--font-body`.
- Small caps/eyebrow labels (`text-xs uppercase tracking-widest`) in `--color-secondary` are the
  recurring "section label" pattern — see the hero's "RESEARCH PROTOTYPE — GLENDA DATASET".

## Layout patterns established so far

- **`.bg-grid`** (in `globals.css`): a faint dotted grid, used behind the hero. Cheap way to make
  a flat background feel more precise/material without adding real decoration.
- **Numbered stage flow** (landing page "How it works"): `01/02/03` in the heading font + a
  hairline rule + icon, not equal-weight icon cards. Use this pattern for any sequential-process
  content instead of a generic feature grid.
- **Editorial pull-quote**: a centered serif-italic quote in a `--color-muted` full-bleed band —
  used for the honest positioning statement. Reuse for any other "important stated claim" content
  rather than a plain paragraph.
- **Real evaluation stats** (`components/EvaluationStats.tsx`): fetches `GET /model-info`
  client-side, renders nothing if it fails or no checkpoint is loaded — never shows a fallback
  number. This is the template for any other "real data or nothing" section.

## Components

Everything reusable lives in `components/`. Notable ones with hard project rules baked in —
**don't bypass them by writing inline markup elsewhere:**

- `Disclaimer.tsx` — the exact required disclaimer text (docs/PLAN.md "Medical framing rules").
  Put this on every screen that shows any model output.
- `DemoDataBadge.tsx` — shown whenever `is_demo_data === true`. Not optional, not fine print.
- `OverlayImage.tsx` — draws bounding boxes from normalized `[0,1]` coordinates; also renders a
  visually-hidden text list of detections so the info isn't color/position-only for screen
  readers. Reused for both `/analyze`'s single image and `/procedure-map`'s per-track previews.
- `ModelStatusPill.tsx` — live "Model active / Demo mode" indicator in the header, sourced from
  `GET /model-info`. Renders nothing on fetch failure rather than showing a stale/wrong state.

## Extending this

- New pages: reuse `Header`, `Disclaimer`, `Button`, and the color tokens — don't invent a new
  palette or font for a "special" page.
- Prefer real data over illustrated/generic content wherever the backend can provide it (see
  `EvaluationStats`, the hero image, `ModelStatusPill`) — it's both more honest and reads as more
  premium than stock illustration.
- Icons: `lucide-react` only, no emoji-as-icon (see ui-ux-pro-max Quick Reference §4).
- Before shipping a new screen, run through the accessibility checklist in the skill's Quick
  Reference (contrast, focus states, touch targets ≥44px, `prefers-reduced-motion`) — verified
  manually in the browser tool for this redesign at desktop, mobile (375px), and both color
  schemes.
