"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, FolderOpen, Loader2, Plus, Stethoscope } from "lucide-react";
import { Button } from "@/components/Button";
import { listCases, ApiError } from "@/lib/api";
import type { Case } from "@/lib/types";

const FOLLOWUP_LABELS: Record<string, string> = {
  none: "No follow-up set",
  pending: "Follow-up pending",
  completed: "Follow-up completed",
};

function statusBadge(c: Case) {
  if (c.pending_review_count > 0) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/70 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
        <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
        {c.pending_review_count} awaiting surgeon review
      </span>
    );
  }
  const label = c.report_sent_at
    ? "Report sent"
    : FOLLOWUP_LABELS[c.followup_status] ?? c.followup_status;
  const tone = c.report_sent_at
    ? "border-[var(--color-primary)]/30 text-[var(--color-primary)]"
    : "border-[var(--color-border-strong)] text-[var(--color-foreground-muted)]";
  const Icon = c.report_sent_at ? CheckCircle2 : Clock;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${tone}`}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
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
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-[var(--color-border)] px-6 py-14 text-center text-[var(--color-foreground-muted)]">
            <FolderOpen className="h-8 w-8 text-[var(--color-border-strong)]" aria-hidden="true" />
            <p>
              No cases yet.{" "}
              <Link href="/cases/new" className="font-medium text-[var(--color-primary)] underline underline-offset-2">
                Create the first one
              </Link>
              .
            </p>
          </div>
        )}

        {cases !== null && cases.length > 0 && (
          <div className="mb-6 grid grid-cols-3 gap-3 sm:gap-4">
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-4 py-4 sm:px-5">
              <p className="text-2xl font-semibold text-[var(--color-foreground)] sm:text-3xl">
                {cases.length}
              </p>
              <p className="mt-1 text-xs text-[var(--color-foreground-muted)] sm:text-sm">Total cases</p>
            </div>
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-4 py-4 sm:px-5">
              <p className="text-2xl font-semibold text-[var(--color-foreground)] sm:text-3xl">
                {cases.filter((c) => c.pending_review_count > 0).length}
              </p>
              <p className="mt-1 text-xs text-[var(--color-foreground-muted)] sm:text-sm">Awaiting surgeon review</p>
            </div>
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-4 py-4 sm:px-5">
              <p className="text-2xl font-semibold text-[var(--color-foreground)] sm:text-3xl">
                {cases.filter((c) => c.report_sent_at).length}
              </p>
              <p className="mt-1 text-xs text-[var(--color-foreground-muted)] sm:text-sm">Reports sent</p>
            </div>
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
