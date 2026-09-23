import { ShieldAlert } from "lucide-react";
import { DISCLAIMER_TEXT } from "@/lib/types";

/**
 * Required on every screen that displays any AI/model output — see docs/PLAN.md
 * "Medical framing rules". Do not remove or reword this without checking that doc.
 */
export function Disclaimer({ className = "" }: { className?: string }) {
  return (
    <div
      role="note"
      className={`flex items-start gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-muted)] px-4 py-3 text-sm text-[var(--color-foreground)] ${className}`}
    >
      <ShieldAlert
        className="mt-0.5 h-5 w-5 flex-shrink-0 text-[var(--color-primary)]"
        aria-hidden="true"
      />
      <p>
        <span className="font-semibold">Research prototype.</span> {DISCLAIMER_TEXT}
      </p>
    </div>
  );
}
