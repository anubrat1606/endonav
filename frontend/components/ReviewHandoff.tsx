"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, Loader2, RotateCcw, Stethoscope } from "lucide-react";
import { handOffToReview, ApiError, type AnalysisSource } from "@/lib/api";
import type { CaseDetail } from "@/lib/types";

type HandoffState =
  | { status: "idle" }
  | { status: "sending" }
  | { status: "sent"; caseDetail: CaseDetail }
  | { status: "error"; message: string };

/**
 * Every analysis run with at least one candidate region is automatically opened as a case for
 * surgeon review — the AI's output never stops at "here's a box", it always lands in front of a
 * clinician who confirms, edits or rejects it (see docs/CASE_WORKFLOW.md).
 */
export function useReviewHandoff(source: AnalysisSource) {
  const [state, setState] = useState<HandoffState>({ status: "idle" });
  const lastFrames = useRef<Blob[]>([]);

  const send = useCallback(
    async (frames: Blob[]) => {
      if (frames.length === 0) return;
      lastFrames.current = frames;
      setState({ status: "sending" });
      try {
        const caseDetail = await handOffToReview(source, frames);
        setState({ status: "sent", caseDetail });
      } catch (err) {
        setState({
          status: "error",
          message: err instanceof ApiError ? err.message : "Could not open a review case.",
        });
      }
    },
    [source]
  );

  const retry = useCallback(() => send(lastFrames.current), [send]);
  const reset = useCallback(() => {
    lastFrames.current = [];
    setState({ status: "idle" });
  }, []);

  return { state, send, retry, reset };
}

export function ReviewHandoffBanner({
  state,
  onRetry,
}: {
  state: HandoffState;
  onRetry: () => void;
}) {
  if (state.status === "idle") return null;

  if (state.status === "sending") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex items-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)] px-4 py-3 text-sm text-[var(--color-foreground-muted)]"
      >
        <Loader2 className="h-4 w-4 animate-spin text-[var(--color-primary)] motion-reduce:animate-none" aria-hidden="true" />
        Opening a surgeon-review case with these AI findings…
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-destructive)]/40 bg-[var(--color-destructive)]/5 px-4 py-3 text-sm"
      >
        <span className="flex items-center gap-2 text-[var(--color-destructive)]">
          <AlertCircle className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
          Couldn&apos;t send to surgeon review: {state.message}
        </span>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[var(--color-foreground)] underline underline-offset-4"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry
        </button>
      </div>
    );
  }

  const { caseDetail } = state;
  const n = caseDetail.findings.length;
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--color-primary)]/40 bg-[var(--color-primary)]/[0.07] px-4 py-3.5"
    >
      <div className="flex min-w-0 flex-1 basis-72 items-start gap-3">
        <div className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-lg bg-[var(--color-primary)]/15">
          <Stethoscope className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
        </div>
        <div className="text-sm">
          <p className="font-medium text-[var(--color-foreground)]">
            Sent to surgeon review as{" "}
            <span className="font-mono">{caseDetail.case_label}</span>
          </p>
          <p className="mt-0.5 text-[var(--color-foreground-muted)]">
            {n} AI finding{n === 1 ? "" : "s"} awaiting confirmation. Nothing reaches a patient
            until a doctor confirms or edits it.
          </p>
        </div>
      </div>
      <Link
        href={`/cases/${caseDetail.id}`}
        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-4 text-sm font-medium text-[var(--color-on-primary)] transition-[filter] duration-150 hover:brightness-110"
      >
        Review case
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  );
}
