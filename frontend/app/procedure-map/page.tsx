"use client";

import { useState } from "react";
import { Loader2, RotateCcw } from "lucide-react";
import { UploadDropzone } from "@/components/UploadDropzone";
import { ProcedureMapTable } from "@/components/ProcedureMapTable";
import { DemoDataBadge } from "@/components/DemoDataBadge";
import { Disclaimer } from "@/components/Disclaimer";
import { SecondLookAlert } from "@/components/SecondLookAlert";
import { OverlayImage } from "@/components/OverlayImage";
import { Button } from "@/components/Button";
import { ReviewHandoffBanner, useReviewHandoff } from "@/components/ReviewHandoff";
import { analyzeProcedureVideo, ApiError } from "@/lib/api";
import { ANATOMICAL_REGION_LABELS, type ProcedureSummary } from "@/lib/types";

type Status = "idle" | "processing" | "done" | "error";

export default function ProcedureMapPage() {
  const [status, setStatus] = useState<Status>("idle");
  const [summary, setSummary] = useState<ProcedureSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const handoff = useReviewHandoff("procedure-map");

  async function handleFile(file: File) {
    setStatus("processing");
    setError(null);

    try {
      const result = await analyzeProcedureVideo(file);
      setSummary(result);
      setStatus("done");
      if (result.tracked_regions.length > 0) {
        // One representative frame per distinct track — the same evidence shown on screen.
        const frames = await Promise.all(
          result.tracked_regions.slice(0, 8).map((r) => fetch(r.frame_data_url).then((res) => res.blob()))
        );
        handoff.send(frames);
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Something went wrong analyzing this clip."
      );
      setStatus("error");
    }
  }

  function reset() {
    handoff.reset();
    setStatus("idle");
    setSummary(null);
    setError(null);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="text-2xl font-semibold text-[var(--color-foreground)] sm:text-3xl">
        Procedure map
      </h1>
      <p className="mt-2 max-w-2xl text-[var(--color-foreground-muted)]">
        Upload a short laparoscopic clip. EndoNav extracts frames, tracks candidate regions
        across them, and deduplicates repeat detections of the same region into a
        procedure-level map — this is offline analysis, not a live feed.
      </p>

      <div className="mt-8">
        {status === "idle" && (
          <UploadDropzone
            onFileSelected={handleFile}
            accept="video/mp4,video/quicktime"
            label="Drop a short laparoscopic clip here, or click to browse"
            hint="MP4 or MOV, ideally under a minute. Research prototype — non-identifying sample or research-licensed footage only."
          />
        )}

        {status === "processing" && (
          <div
            role="status"
            aria-live="polite"
            className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)] px-6 py-10 text-center"
          >
            <Loader2
              className="h-8 w-8 animate-spin text-[var(--color-primary)] motion-reduce:animate-none"
              aria-hidden="true"
            />
            <p className="font-medium text-[var(--color-foreground)]">
              Extracting frames and tracking candidate regions…
            </p>
            <p className="text-sm text-[var(--color-foreground-muted)]">
              This can take a little while for longer clips. Offline analysis, not real-time.
            </p>
          </div>
        )}

        {status === "error" && (
          <div
            role="alert"
            className="rounded-xl border border-[var(--color-destructive)]/40 bg-[var(--color-destructive)]/5 px-6 py-8 text-center"
          >
            <p className="font-medium text-[var(--color-destructive)]">{error}</p>
            <Button variant="secondary" className="mt-4" onClick={reset}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Try again
            </Button>
          </div>
        )}

        {status === "done" && summary && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-[var(--color-foreground)]">Result</h2>
              {summary.is_demo_data && <DemoDataBadge />}
            </div>

            <ReviewHandoffBanner state={handoff.state} onRetry={handoff.retry} />

            <ProcedureMapTable entries={summary.procedure_map} />
            <SecondLookAlert count={summary.second_look_count} />

            {summary.tracked_regions.length > 0 && (
              <div>
                <h3 className="text-base font-semibold text-[var(--color-foreground)]">
                  Detected regions
                </h3>
                <p className="mt-1 text-sm text-[var(--color-foreground-muted)]">
                  One representative frame per distinct tracked region — this is what the count
                  above and the second-look alert are based on.
                </p>
                <div className="mt-4 grid gap-6 sm:grid-cols-2">
                  {summary.tracked_regions.map((region) => (
                    <div key={region.track_id}>
                      <OverlayImage
                        src={region.frame_data_url}
                        alt={`Representative frame for ${region.track_id}, showing the tracked candidate region`}
                        regions={[
                          {
                            id: region.track_id,
                            bbox: region.bbox,
                            confidence: region.confidence,
                            anatomical_region: region.anatomical_region,
                            second_look_flag: region.second_look_flag,
                          },
                        ]}
                      />
                      <div className="mt-2 flex items-center justify-between text-sm">
                        <span className="font-medium text-[var(--color-foreground)]">
                          {ANATOMICAL_REGION_LABELS[region.anatomical_region]}
                        </span>
                        <span className="tabular-nums text-[var(--color-foreground-muted)]">
                          {Math.round(region.confidence * 100)}% confidence
                          {region.second_look_flag ? " · flagged" : ""}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Disclaimer />

            <Button variant="secondary" onClick={reset}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Analyze another clip
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
