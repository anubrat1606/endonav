import type { ProcedureMapEntry } from "@/lib/types";
import { ANATOMICAL_REGION_LABELS } from "@/lib/types";

export function ProcedureMapTable({ entries }: { entries: ProcedureMapEntry[] }) {
  const maxCount = Math.max(1, ...entries.map((e) => e.distinct_region_count));

  if (entries.length === 0) {
    return (
      <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-muted)] px-4 py-6 text-center text-sm text-[var(--color-foreground-muted)]">
        No candidate regions were tracked in this clip.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-[var(--color-border)]">
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">
          Distinct suspicious regions observed per anatomical region during the procedure
        </caption>
        <thead>
          <tr className="bg-[var(--color-muted)] text-sm text-[var(--color-foreground)]">
            <th scope="col" className="px-4 py-3 font-semibold">
              Anatomical region
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              Distinct regions observed
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border)]">
          {entries.map((entry) => (
            <tr key={entry.anatomical_region}>
              <td className="px-4 py-3 text-sm font-medium text-[var(--color-foreground)]">
                {ANATOMICAL_REGION_LABELS[entry.anatomical_region]}
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="w-6 text-sm tabular-nums text-[var(--color-foreground)]">
                    {entry.distinct_region_count}
                  </span>
                  <div className="h-2 flex-1 max-w-40 overflow-hidden rounded-full bg-[var(--color-muted)]">
                    <div
                      className="h-full rounded-full bg-[var(--color-primary)]"
                      style={{
                        width: `${(entry.distinct_region_count / maxCount) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
