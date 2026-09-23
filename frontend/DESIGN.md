# Frontend design system

Generated via the `ui-ux-pro-max` skill's design-system search for a clinical research
dashboard/tool ("Accessible & Ethical" style — targets WCAG AAA, used for healthcare/government/
education products). Stick to this rather than improvising new colors/fonts per-component —
consistency matters more than any individual choice here.

## Style

**Accessible & Ethical**: high contrast, large text (16px+ body), visible focus rings,
screen-reader-friendly semantics. No neon colors, no heavy motion, no "AI purple/pink gradient"
clichés — those read as generic SaaS/consumer, not as a trustworthy clinical tool.

## Colors

Defined as CSS custom properties in `app/globals.css` (light + dark, via
`prefers-color-scheme`) — **always reference the variable, never hardcode a hex value in a
component.**

| Token | Light | Role |
|---|---|---|
| `--color-primary` | `#0891B2` (cyan) | Primary actions, nav active state, focus ring |
| `--color-accent` | `#059669` (health green) | Primary CTA buttons |
| `--color-background` | `#FFFFFF` | Page background |
| `--color-foreground` | `#164E63` | Body text |
| `--color-muted` | `#ECFEFF` | Card/section backgrounds |
| `--color-border` | `#A5F3FC` | Borders, dividers |
| `--color-destructive` | `#DC2626` | Errors only |

## Typography

- **Headings:** Figtree (500/600/700)
- **Body:** Noto Sans (400/500/700)
- Loaded via `next/font/google` in `app/layout.tsx` (not a CSS `@import` — avoids render-blocking
  font loading). Exposed as `--font-heading` / `--font-body`, wired into Tailwind via `@theme
  inline` in `globals.css`.

## Components

Everything reusable lives in `components/`. Notable ones with hard project rules baked in —
**don't bypass them by writing inline markup elsewhere:**

- `Disclaimer.tsx` — the exact required disclaimer text (docs/PLAN.md "Medical framing rules").
  Put this on every screen that shows any model output.
- `DemoDataBadge.tsx` — shown whenever `is_demo_data === true`. Not optional, not fine print.
- `OverlayImage.tsx` — draws bounding boxes from normalized `[0,1]` coordinates; also renders a
  visually-hidden text list of detections so the info isn't color/position-only for screen
  readers.

## Extending this

- New pages: reuse `Header`, `Disclaimer`, `Button`, and the color tokens — don't invent a new
  palette or font for a "special" page.
- Icons: `lucide-react` only, no emoji-as-icon (see ui-ux-pro-max Quick Reference §4).
- Before shipping a new screen, run through the accessibility checklist in the skill's Quick
  Reference (contrast, focus states, touch targets ≥44px, `prefers-reduced-motion`).
