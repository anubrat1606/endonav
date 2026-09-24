import { Eye } from "lucide-react";

export function SecondLookAlert({ count }: { count: number }) {
  if (count === 0) return null;

  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-lg border border-[var(--color-primary)]/30 bg-[var(--color-background)] px-4 py-3"
    >
      <Eye className="mt-0.5 h-5 w-5 flex-shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
      <div>
        <p className="font-semibold text-[var(--color-foreground)]">
          Second-look alert — {count} {count === 1 ? "region" : "regions"} flagged
        </p>
        <p className="mt-0.5 text-sm text-[var(--color-foreground-muted)]">
          These candidate regions were flagged as worth a closer look. This is not a finding —
          it requires clinician review.
        </p>
      </div>
    </div>
  );
}
