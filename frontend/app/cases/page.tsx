"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/Button";
import { listCases, ApiError } from "@/lib/api";
import type { Case } from "@/lib/types";

const FOLLOWUP_LABELS: Record<string, string> = {
  none: "No follow-up set",
  pending: "Follow-up pending",
  completed: "Follow-up completed",
};

function statusBadge(c: Case) {
  const label = c.report_sent_at
    ? "Report sent"
    : FOLLOWUP_LABELS[c.followup_status] ?? c.followup_status;
  const tone = c.report_sent_at
    ? "border-[var(--color-primary)]/30 text-[var(--color-primary)]"
    : "border-[var(--color-border-strong)] text-[var(--color-foreground-muted)]";
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${tone}`}>
      {label}
    </span>
  );
}

export default function CasesPage() {
  const [cases, setCases] = useState<Case[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listCases()
      .then(setCases)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Could not load cases."));
  }, []);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--color-foreground)] sm:text-3xl">Cases</h1>
          <p className="mt-2 max-w-2xl text-[var(--color-foreground-muted)]">
            AI detects candidate regions, a doctor reviews each one, and only doctor-verified
            findings ever reach a patient report.
          </p>
        </div>
        <Link href="/cases/new">
          <Button>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New case
          </Button>
        </Link>
      </div>

      <div className="mt-8">
        {error && (
          <p role="alert" className="rounded-lg border border-[var(--color-destructive)]/40 bg-[var(--color-destructive)]/5 px-4 py-3 text-sm text-[var(--color-destructive)]">
            {error}
          </p>
        )}

        {!error && cases === null && (
          <div className="flex min-h-40 items-center justify-center gap-3 text-[var(--color-foreground-muted)]">
            <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            Loading cases…
          </div>
        )}

        {cases !== null && cases.length === 0 && (
          <div className="rounded-xl border border-dashed border-[var(--color-border)] px-6 py-10 text-center text-[var(--color-foreground-muted)]">
            No cases yet.{" "}
            <Link href="/cases/new" className="font-medium text-[var(--color-primary)] underline underline-offset-2">
              Create the first one
            </Link>
            .
          </div>
        )}

        {cases !== null && cases.length > 0 && (
          <ul className="divide-y divide-[var(--color-border)] rounded-xl border border-[var(--color-border)]">
            {cases.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/cases/${c.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition-colors duration-150 hover:bg-[var(--color-muted)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-ring)]"
                >
                  <div>
                    <p className="font-medium text-[var(--color-foreground)]">{c.case_label}</p>
                    <p className="text-sm text-[var(--color-foreground-muted)]">
                      {c.procedure} · {c.procedure_date} · Patient {c.patient_label}
                    </p>
                  </div>
                  {statusBadge(c)}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
