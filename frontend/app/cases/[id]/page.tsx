"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  Activity,
  CheckCircle2,
  ClipboardList,
  Eye,
  FileText,
  Loader2,
  Send,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/Button";
import { UploadDropzone } from "@/components/UploadDropzone";
import { OverlayImage } from "@/components/OverlayImage";
import { Disclaimer } from "@/components/Disclaimer";
import { DemoDataBadge } from "@/components/DemoDataBadge";
import {
  analyzeCase,
  generateReport,
  getCase,
  getModelInfo,
  reportFileUrl,
  reviewFinding,
  sendReport,
  updateFollowup,
  ApiError,
} from "@/lib/api";
import {
  ANATOMICAL_REGION_LABELS,
  type CaseDetail,
  type Finding,
  type ModelInfo,
} from "@/lib/types";

function formatTimestamp(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

const FIELD_CLASS =
  "mt-1 w-full rounded-md border border-[var(--color-border-strong)] bg-[var(--color-card)] px-3 py-2 text-sm text-[var(--color-foreground)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--color-ring)]";

const STATUS_LABEL: Record<string, string> = {
  pending: "Awaiting doctor review",
  confirm: "Confirmed by doctor",
  edit: "Edited & confirmed by doctor",
  reject: "Rejected by doctor",
};

const STATUS_TONE: Record<string, string> = {
  pending: "border-amber-300 text-amber-800 dark:border-amber-700 dark:text-amber-300",
  confirm: "border-[var(--color-primary)]/40 text-[var(--color-primary)]",
  edit: "border-[var(--color-primary)]/40 text-[var(--color-primary)]",
  reject: "border-[var(--color-border-strong)] text-[var(--color-foreground-muted)]",
};

interface ReviewDraft {
  finding_id: string;
  decision: "confirm" | "edit" | "reject";
  final_label: string;
  final_location: string;
  doctor_note: string;
}

function FindingCard({
  finding,
  onReview,
}: {
  finding: Finding;
  onReview: (input: ReviewDraft) => Promise<void>;
}) {
  const [draft, setDraft] = useState<ReviewDraft | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const suggestedLabel = `Suspicious region — ${ANATOMICAL_REGION_LABELS[finding.ai_anatomical_region]}`;

  function startReview(decision: ReviewDraft["decision"]) {
    setError(null);
    if (decision === "reject") {
      setDraft({ finding_id: finding.id, decision, final_label: "", final_location: "", doctor_note: "" });
      return;
    }
    setDraft({
      finding_id: finding.id,
      decision,
      final_label: decision === "confirm" ? suggestedLabel : "",
      final_location: "",
      doctor_note: "",
    });
  }

  async function submit() {
    if (!draft) return;
    setSubmitting(true);
    setError(null);
    try {
      await onReview(draft);
      setDraft(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save this review.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-xl border border-[var(--color-border)] px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-[var(--color-foreground)]">
            {ANATOMICAL_REGION_LABELS[finding.ai_anatomical_region]}
          </span>
          <span className="tabular-nums text-sm text-[var(--color-foreground-muted)]">
            {Math.round(finding.ai_confidence * 100)}% AI confidence
          </span>
          {finding.ai_is_demo_data && <DemoDataBadge />}
        </div>
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_TONE[finding.review_status]}`}
        >
          {STATUS_LABEL[finding.review_status] ?? finding.review_status}
        </span>
      </div>

      {finding.ai_second_look_flag && (
        <p className="mt-2 flex items-center gap-1.5 text-sm text-[var(--color-primary)]">
          <Eye className="h-4 w-4" aria-hidden="true" />
          Flagged for second-look review
        </p>
      )}

      {finding.frame_data_url && (
        <div className="mt-3">
          <OverlayImage
            src={finding.frame_data_url}
            alt={`Uploaded frame for this finding, with the AI's candidate region outlined at ${Math.round(finding.ai_confidence * 100)}% confidence`}
            regions={[
              {
                id: finding.id,
                bbox: finding.ai_bbox,
                confidence: finding.ai_confidence,
                anatomical_region: finding.ai_anatomical_region,
                second_look_flag: finding.ai_second_look_flag,
              },
            ]}
          />
        </div>
      )}

      {finding.review_status !== "pending" && (
        <div className="mt-3 space-y-1 rounded-lg bg-[var(--color-muted)] px-4 py-3 text-sm">
          {finding.final_label && (
            <p>
              <span className="font-medium text-[var(--color-foreground)]">Doctor&apos;s finding: </span>
              {finding.final_label}
            </p>
          )}
          {finding.final_location && (
            <p>
              <span className="font-medium text-[var(--color-foreground)]">Location: </span>
              {finding.final_location}
            </p>
          )}
          {finding.doctor_note && (
            <p>
              <span className="font-medium text-[var(--color-foreground)]">Note: </span>
              {finding.doctor_note}
            </p>
          )}
          {finding.reviewed_at && (
            <p className="text-xs text-[var(--color-foreground-muted)]">
              Reviewed {formatTimestamp(finding.reviewed_at)}
            </p>
          )}
        </div>
      )}

      <details className="mt-3 text-xs text-[var(--color-foreground-muted)]">
        <summary className="cursor-pointer select-none font-medium">Detection detail</summary>
        <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3">
          <div>
            <dt className="text-[10px] uppercase tracking-wide">Bounding box (x_min, y_min)</dt>
            <dd className="tabular-nums">
              {finding.ai_bbox.x_min.toFixed(3)}, {finding.ai_bbox.y_min.toFixed(3)}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-wide">Bounding box (x_max, y_max)</dt>
            <dd className="tabular-nums">
              {finding.ai_bbox.x_max.toFixed(3)}, {finding.ai_bbox.y_max.toFixed(3)}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-wide">Second-look threshold</dt>
            <dd>{finding.ai_second_look_flag ? "Exceeded" : "Not exceeded"}</dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-wide">Anatomical classification</dt>
            <dd>{ANATOMICAL_REGION_LABELS[finding.ai_anatomical_region]}</dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-wide">Finding ID</dt>
            <dd className="truncate font-mono">{finding.id}</dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-wide">Detected</dt>
            <dd>{formatTimestamp(finding.created_at)}</dd>
          </div>
        </dl>
      </details>

      {finding.review_status === "pending" && !draft && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="secondary" className="px-3 py-2 text-xs" onClick={() => startReview("confirm")}>
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Confirm
          </Button>
          <Button variant="secondary" className="px-3 py-2 text-xs" onClick={() => startReview("edit")}>
            Edit &amp; confirm
          </Button>
          <Button variant="secondary" className="px-3 py-2 text-xs" onClick={() => startReview("reject")}>
            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Reject
          </Button>
        </div>
      )}

      {draft && (
        <div className="mt-3 space-y-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-4 py-4">
          {draft.decision !== "reject" && (
            <>
              <div>
                <label className="text-xs font-medium text-[var(--color-foreground)]">
                  Doctor&apos;s finding (required, patient-facing)
                </label>
                <input
                  className={FIELD_CLASS}
                  value={draft.final_label}
                  onChange={(e) => setDraft({ ...draft, final_label: e.target.value })}
                  placeholder="e.g. Superficial endometriosis lesion"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--color-foreground)]">
                  Location (optional)
                </label>
                <input
                  className={FIELD_CLASS}
                  value={draft.final_location}
                  onChange={(e) => setDraft({ ...draft, final_location: e.target.value })}
                  placeholder="e.g. Left pelvic region"
                />
              </div>
            </>
          )}
          <div>
            <label className="text-xs font-medium text-[var(--color-foreground)]">
              Note {draft.decision === "reject" ? "(why this was rejected — internal only)" : "(optional, may appear in the patient report)"}
            </label>
            <textarea
              className={FIELD_CLASS}
              rows={2}
              value={draft.doctor_note}
              onChange={(e) => setDraft({ ...draft, doctor_note: e.target.value })}
            />
          </div>

          {error && <p className="text-xs text-[var(--color-destructive)]">{error}</p>}

          <div className="flex gap-2">
            <Button
              className="px-3 py-2 text-xs"
              onClick={submit}
              disabled={submitting || (draft.decision !== "reject" && !draft.final_label.trim())}
            >
              {submitting ? "Saving…" : "Save review"}
            </Button>
            <Button variant="secondary" className="px-3 py-2 text-xs" onClick={() => setDraft(null)}>
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CaseDetailPage() {
  const params = useParams<{ id: string }>();
  const caseId = params.id;

  const [caseDetail, setCaseDetail] = useState<CaseDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [modelInfo, setModelInfo] = useState<ModelInfo | null>(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewFindingIds, setPreviewFindingIds] = useState<Set<string>>(new Set());

  const [reportBusy, setReportBusy] = useState(false);
  const [reportUrl, setReportUrl] = useState<string | null>(null);
  const [reportError, setReportError] = useState<string | null>(null);

  const [sendBusy, setSendBusy] = useState(false);
  const [sendMessage, setSendMessage] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);

  const [followupNextStep, setFollowupNextStep] = useState("");
  const [followupDueDate, setFollowupDueDate] = useState("");
  const [followupStatus, setFollowupStatus] = useState("pending");
  const [followupBusy, setFollowupBusy] = useState(false);
  const [followupError, setFollowupError] = useState<string | null>(null);

  const refresh = useCallback(() => {
    getCase(caseId)
      .then((detail) => {
        setCaseDetail(detail);
        setFollowupNextStep(detail.followup_next_step ?? "");
        setFollowupDueDate(detail.followup_due_date ?? "");
        setFollowupStatus(detail.followup_status === "none" ? "pending" : detail.followup_status);
      })
      .catch((err) => setLoadError(err instanceof ApiError ? err.message : "Could not load this case."));
  }, [caseId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    getModelInfo()
      .then(setModelInfo)
      .catch(() => {}); // provenance panel just omits itself if unreachable
  }, []);

  async function handleAnalyze(file: File) {
    setAnalyzing(true);
    setAnalyzeError(null);
    const existingIds = new Set(caseDetail?.findings.map((f) => f.id) ?? []);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));

    try {
      const detail = await analyzeCase(caseId, file);
      setCaseDetail(detail);
      setPreviewFindingIds(new Set(detail.findings.filter((f) => !existingIds.has(f.id)).map((f) => f.id)));
    } catch (err) {
      setAnalyzeError(err instanceof ApiError ? err.message : "Could not analyze this image.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleReview(draft: ReviewDraft) {
    const updated = await reviewFinding(caseId, draft.finding_id, {
      decision: draft.decision,
      final_label: draft.decision === "reject" ? null : draft.final_label.trim(),
      final_location: draft.decision === "reject" ? null : draft.final_location.trim() || null,
      doctor_note: draft.doctor_note.trim() || null,
    });
    setCaseDetail((prev) =>
      prev ? { ...prev, findings: prev.findings.map((f) => (f.id === updated.id ? updated : f)) } : prev
    );
  }

  async function handleGenerateReport() {
    setReportBusy(true);
    setReportError(null);
    try {
      const { report_url } = await generateReport(caseId);
      setReportUrl(report_url);
    } catch (err) {
      setReportError(err instanceof ApiError ? err.message : "Could not generate the report.");
    } finally {
      setReportBusy(false);
    }
  }

  async function handleSend() {
    setSendBusy(true);
    setSendError(null);
    try {
      const result = await sendReport(caseId);
      setSendMessage(result.message_preview);
      refresh();
    } catch (err) {
      setSendError(err instanceof ApiError ? err.message : "Could not send the report.");
    } finally {
      setSendBusy(false);
    }
  }

  async function handleFollowup() {
    setFollowupBusy(true);
    setFollowupError(null);
    try {
      const updated = await updateFollowup(caseId, {
        next_step: followupNextStep.trim() || null,
        due_date: followupDueDate.trim() || null,
        status: followupStatus,
      });
      setCaseDetail((prev) => (prev ? { ...prev, ...updated } : prev));
    } catch (err) {
      setFollowupError(err instanceof ApiError ? err.message : "Could not save follow-up.");
    } finally {
      setFollowupBusy(false);
    }
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <p role="alert" className="rounded-lg border border-[var(--color-destructive)]/40 bg-[var(--color-destructive)]/5 px-4 py-3 text-sm text-[var(--color-destructive)]">
          {loadError}
        </p>
      </div>
    );
  }

  if (!caseDetail) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="flex min-h-40 items-center justify-center gap-3 text-[var(--color-foreground-muted)]">
          <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          Loading case…
        </div>
      </div>
    );
  }

  const verifiedFindings = caseDetail.findings.filter((f) => f.review_status === "confirm" || f.review_status === "edit");
  const canGenerateReport = verifiedFindings.length > 0;
  const previewFindings = caseDetail.findings.filter((f) => previewFindingIds.has(f.id));

  const rejectedCount = caseDetail.findings.filter((f) => f.review_status === "reject").length;
  const pendingCount = caseDetail.findings.filter((f) => f.review_status === "pending").length;
  const secondLookCount = caseDetail.findings.filter((f) => f.ai_second_look_flag).length;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="text-2xl font-semibold text-[var(--color-foreground)] sm:text-3xl">
        {caseDetail.case_label}
      </h1>
      <p className="mt-2 text-[var(--color-foreground-muted)]">
        {caseDetail.procedure} · {caseDetail.procedure_date} · Patient {caseDetail.patient_label}
      </p>
      <p className="mt-1 font-mono text-xs text-[var(--color-foreground-muted)]">
        Case ID {caseDetail.id} · Opened {formatTimestamp(caseDetail.created_at)}
      </p>

      {/* --- Case overview --- */}
      <section className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-4 py-3">
          <p className="text-xl font-semibold text-[var(--color-foreground)]">
            {caseDetail.findings.length}
          </p>
          <p className="text-xs text-[var(--color-foreground-muted)]">Findings recorded</p>
        </div>
        <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-4 py-3">
          <p className="text-xl font-semibold text-[var(--color-foreground)]">{verifiedFindings.length}</p>
          <p className="text-xs text-[var(--color-foreground-muted)]">Confirmed / edited</p>
        </div>
        <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-4 py-3">
          <p className="text-xl font-semibold text-[var(--color-foreground)]">{rejectedCount}</p>
          <p className="text-xs text-[var(--color-foreground-muted)]">Rejected by doctor</p>
        </div>
        <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-4 py-3">
          <p className="text-xl font-semibold text-[var(--color-foreground)]">{pendingCount}</p>
          <p className="text-xs text-[var(--color-foreground-muted)]">Awaiting review</p>
        </div>
      </section>

      {/* --- Detection system provenance --- */}
      {modelInfo && (
        <section className="mt-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-muted)] px-5 py-4">
          <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-[var(--color-foreground)]">
            <Activity className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
            Detection system provenance
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-[var(--color-foreground-muted)] sm:grid-cols-4">
            <div>
              <dt className="uppercase tracking-wide">Checkpoint</dt>
              <dd className="font-mono text-[var(--color-foreground)]">
                {modelInfo.checkpoint_name ?? "none loaded"}
              </dd>
            </div>
            <div>
              <dt className="uppercase tracking-wide">Training corpus</dt>
              <dd className="text-[var(--color-foreground)]">{modelInfo.dataset}</dd>
            </div>
            {modelInfo.metrics && (
              <>
                <div>
                  <dt className="uppercase tracking-wide">Precision / recall (held-out)</dt>
                  <dd className="tabular-nums text-[var(--color-foreground)]">
                    {(modelInfo.metrics.precision * 100).toFixed(1)}% /{" "}
                    {(modelInfo.metrics.recall * 100).toFixed(1)}%
                  </dd>
                </div>
                <div>
                  <dt className="uppercase tracking-wide">mAP@0.5 / mAP@0.5:0.95</dt>
                  <dd className="tabular-nums text-[var(--color-foreground)]">
                    {modelInfo.metrics.map_50.toFixed(3)} / {modelInfo.metrics.map_50_95.toFixed(3)}
                  </dd>
                </div>
              </>
            )}
          </dl>
          <p className="mt-3 flex items-start gap-1.5 text-xs text-[var(--color-foreground-muted)]">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" />
            Recorded here for audit purposes — the metrics above describe the detector&apos;s
            documented held-out performance, not this case&apos;s outcome. Every AI finding still
            requires independent clinician review regardless of confidence.
          </p>
        </section>
      )}

      {secondLookCount > 0 && (
        <p className="mt-4 flex items-center gap-2 text-sm font-medium text-[var(--color-primary)]">
          <ClipboardList className="h-4 w-4" aria-hidden="true" />
          {secondLookCount} of {caseDetail.findings.length} finding
          {caseDetail.findings.length === 1 ? "" : "s"} on this case flagged for second-look review
        </p>
      )}

      {/* --- Analyze --- */}
      <section className="mt-10">
        <h2 className="text-lg font-semibold text-[var(--color-foreground)]">Analyze a scan</h2>
        <p className="mt-1 text-sm text-[var(--color-foreground-muted)]">
          Upload a laparoscopic frame to add AI-suggested findings to this case.
        </p>
        <div className="mt-4">
          <UploadDropzone onFileSelected={handleAnalyze} disabled={analyzing} />
        </div>
        {analyzing && (
          <p className="mt-3 flex items-center gap-2 text-sm text-[var(--color-foreground-muted)]">
            <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            Analyzing…
          </p>
        )}
        {analyzeError && <p className="mt-3 text-sm text-[var(--color-destructive)]">{analyzeError}</p>}

        {previewUrl && previewFindings.length > 0 && (
          <div className="mt-4">
            <OverlayImage
              src={previewUrl}
              alt="Uploaded frame with newly detected candidate regions"
              regions={previewFindings.map((f) => ({
                id: f.id,
                bbox: f.ai_bbox,
                confidence: f.ai_confidence,
                anatomical_region: f.ai_anatomical_region,
                second_look_flag: f.ai_second_look_flag,
              }))}
            />
          </div>
        )}
      </section>

      {/* --- Findings --- */}
      <section className="mt-10">
        <h2 className="text-lg font-semibold text-[var(--color-foreground)]">
          Findings ({caseDetail.findings.length})
        </h2>
        <p className="mt-1 text-sm text-[var(--color-foreground-muted)]">
          Every AI-suggested finding needs a doctor decision before it can appear in a patient
          report. AI results are never sent to the patient directly.
        </p>

        <div className="mt-4 space-y-4">
          {caseDetail.findings.length === 0 && (
            <p className="text-sm text-[var(--color-foreground-muted)]">
              No findings yet — analyze a scan above.
            </p>
          )}
          {caseDetail.findings.map((finding) => (
            <FindingCard key={finding.id} finding={finding} onReview={handleReview} />
          ))}
        </div>
      </section>

      {/* --- Report & send --- */}
      <section className="mt-10">
        <h2 className="text-lg font-semibold text-[var(--color-foreground)]">Patient report</h2>
        <p className="mt-1 text-sm text-[var(--color-foreground-muted)]">
          Built only from doctor-confirmed or doctor-edited findings — no AI-internal detail, no
          raw or rejected findings.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button onClick={handleGenerateReport} disabled={!canGenerateReport || reportBusy}>
            <FileText className="h-4 w-4" aria-hidden="true" />
            {reportBusy ? "Generating…" : "Generate report"}
          </Button>
          {!canGenerateReport && (
            <span className="text-sm text-[var(--color-foreground-muted)]">
              Confirm or edit at least one finding first.
            </span>
          )}
          {(reportUrl || caseDetail.report_sent_at) && (
            <a
              href={reportFileUrl(caseId)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-medium text-[var(--color-primary)] underline underline-offset-2"
            >
              View PDF
            </a>
          )}
        </div>
        {reportError && <p className="mt-3 text-sm text-[var(--color-destructive)]">{reportError}</p>}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button
            variant="secondary"
            onClick={handleSend}
            disabled={(!reportUrl && !caseDetail.report_sent_at) || sendBusy}
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            {sendBusy ? "Sending…" : "Send to patient (simulated)"}
          </Button>
          {caseDetail.report_sent_at && (
            <span className="text-sm text-[var(--color-foreground-muted)]">
              Sent {new Date(caseDetail.report_sent_at).toLocaleString()}
            </span>
          )}
        </div>
        {sendError && <p className="mt-3 text-sm text-[var(--color-destructive)]">{sendError}</p>}
        {sendMessage && (
          <div className="mt-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-muted)] px-4 py-3 text-sm whitespace-pre-line">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[var(--color-foreground-muted)]">
              Simulated message preview — no real message is sent
            </p>
            {sendMessage}
          </div>
        )}

        <div className="mt-4">
          <Disclaimer />
        </div>
      </section>

      {/* --- Follow-up --- */}
      <section className="mt-10 pb-4">
        <h2 className="text-lg font-semibold text-[var(--color-foreground)]">Follow-up</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-sm font-medium text-[var(--color-foreground)]">Next step</label>
            <input
              className={FIELD_CLASS}
              value={followupNextStep}
              onChange={(e) => setFollowupNextStep(e.target.value)}
              placeholder="e.g. Follow-up consultation"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-[var(--color-foreground)]">Due date</label>
            <input
              type="date"
              className={FIELD_CLASS}
              value={followupDueDate}
              onChange={(e) => setFollowupDueDate(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-[var(--color-foreground)]">Status</label>
            <select
              className={FIELD_CLASS}
              value={followupStatus}
              onChange={(e) => setFollowupStatus(e.target.value)}
            >
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>
        {followupError && <p className="mt-3 text-sm text-[var(--color-destructive)]">{followupError}</p>}
        <Button variant="secondary" className="mt-4" onClick={handleFollowup} disabled={followupBusy}>
          {followupBusy ? "Saving…" : "Save follow-up"}
        </Button>
      </section>
    </div>
  );
}
