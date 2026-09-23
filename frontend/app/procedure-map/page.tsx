import { ProcedureMapTable } from "@/components/ProcedureMapTable";
import { DemoDataBadge } from "@/components/DemoDataBadge";
import { Disclaimer } from "@/components/Disclaimer";
import { SecondLookAlert } from "@/components/SecondLookAlert";
import { getDemoProcedureSummary } from "@/lib/api";

export default async function ProcedureMapPage() {
  // See lib/api.ts — this is demo data until Day 3's tracking/mapping pipeline exists.
  const summary = await getDemoProcedureSummary();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--color-foreground)] sm:text-3xl">
            Procedure map
          </h1>
          <p className="mt-2 max-w-2xl text-[var(--color-foreground)]/70">
            Distinct candidate suspicious regions observed across a procedure, tracked and
            deduplicated across frames rather than counted per-frame.
          </p>
        </div>
        {summary.is_demo_data && <DemoDataBadge />}
      </div>

      <div className="mt-8 space-y-6">
        <ProcedureMapTable entries={summary.procedure_map} />
        <SecondLookAlert count={summary.second_look_count} />
        <Disclaimer />
      </div>
    </div>
  );
}
