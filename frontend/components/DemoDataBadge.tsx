import { FlaskConical } from "lucide-react";

/**
 * Unmissable badge for any screen showing is_demo_data === true. This is a hard project rule
 * (docs/PLAN.md "Demo vs. real output") — never hide or shrink this into fine print.
 */
export function DemoDataBadge() {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-amber-800 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-300"
      role="status"
    >
      <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
      Demo data — not a real prediction
    </span>
  );
}
