"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/Button";
import { createCase, ApiError } from "@/lib/api";

const FIELD_CLASS =
  "mt-1 w-full rounded-md border border-[var(--color-border-strong)] bg-[var(--color-card)] px-3 py-2 text-[var(--color-foreground)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--color-ring)]";

export default function NewCasePage() {
  const router = useRouter();
  const [caseLabel, setCaseLabel] = useState("");
  const [patientLabel, setPatientLabel] = useState("");
  const [procedureName, setProcedureName] = useState("Laparoscopy");
  const [procedureDate, setProcedureDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const created = await createCase({
        case_label: caseLabel,
        patient_label: patientLabel,
        procedure: procedureName,
        procedure_date: procedureDate,
      });
      router.push(`/cases/${created.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create the case.");
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
      <h1 className="text-2xl font-semibold text-[var(--color-foreground)] sm:text-3xl">New case</h1>
      <p className="mt-2 text-[var(--color-foreground-muted)]">
        Use a de-identified patient label — no names or identifying details.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <div>
          <label htmlFor="case_label" className="text-sm font-medium text-[var(--color-foreground)]">
            Case ID
          </label>
          <input
            id="case_label"
            required
            maxLength={100}
            placeholder="ENDO-003"
            value={caseLabel}
            onChange={(e) => setCaseLabel(e.target.value)}
            className={FIELD_CLASS}
          />
        </div>

        <div>
          <label htmlFor="patient_label" className="text-sm font-medium text-[var(--color-foreground)]">
            Patient label (de-identified)
          </label>
          <input
            id="patient_label"
            required
            maxLength={100}
            placeholder="P-1024"
            value={patientLabel}
            onChange={(e) => setPatientLabel(e.target.value)}
            className={FIELD_CLASS}
          />
        </div>

        <div>
          <label htmlFor="procedure" className="text-sm font-medium text-[var(--color-foreground)]">
            Procedure
          </label>
          <input
            id="procedure"
            required
            maxLength={200}
            value={procedureName}
            onChange={(e) => setProcedureName(e.target.value)}
            className={FIELD_CLASS}
          />
        </div>

        <div>
          <label htmlFor="procedure_date" className="text-sm font-medium text-[var(--color-foreground)]">
            Date
          </label>
          <input
            id="procedure_date"
            type="date"
            required
            value={procedureDate}
            onChange={(e) => setProcedureDate(e.target.value)}
            className={FIELD_CLASS}
          />
        </div>

        {error && (
          <p role="alert" className="rounded-lg border border-[var(--color-destructive)]/40 bg-[var(--color-destructive)]/5 px-4 py-3 text-sm text-[var(--color-destructive)]">
            {error}
          </p>
        )}

        <Button type="submit" disabled={submitting}>
          {submitting ? "Creating…" : "Create case"}
        </Button>
      </form>
    </div>
  );
}
