"use client";

import { useState } from "react";
import { Loader2, RotateCcw } from "lucide-react";
import { UploadDropzone } from "@/components/UploadDropzone";
import { OverlayImage } from "@/components/OverlayImage";
import { Disclaimer } from "@/components/Disclaimer";
import { DemoDataBadge } from "@/components/DemoDataBadge";
import { SecondLookAlert } from "@/components/SecondLookAlert";
import { Button } from "@/components/Button";
import { ReviewHandoffBanner, useReviewHandoff } from "@/components/ReviewHandoff";
import { predictImage, ApiError } from "@/lib/api";
import { ANATOMICAL_REGION_LABELS, type PredictionResult } from "@/lib/types";

type Status = "idle" | "processing" | "done" | "error";

export default function AnalyzePage() {
  const [status, setStatus] = useState<Status>("idle");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const handoff = useReviewHandoff("analyze");

  async function handleFile(file: File) {
    setStatus("processing");
    setError(null);
    setImageUrl(URL.createObjectURL(file));

    try {
      const prediction = await predictImage(file);
      setResult(prediction);
      setStatus("done");
      if (prediction.regions.length > 0) handoff.send([file]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong analyzing this image.");
      setStatus("error");
    }
  }

  function reset() {
    handoff.reset();
    setStatus("idle");
    setResult(null);
    setError(null);
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    setImageUrl(null);
  }

  const secondLookCount = result?.regions.filter((r) => r.second_look_flag).length ?? 0;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="text-2xl font-semibold text-[var(--color-foreground)] sm:text-3xl">
        Analyze an image
      </h1>
      <p className="mt-2 max-w-2xl text-[var(--color-foreground-muted)]">
        Upload a single laparoscopic frame. EndoNav will highlight candidate suspicious regions
        for review — this is offline, near-instant analysis of a still image, not a live feed.
      </p>

      <div className="mt-8">
        {status === "idle" && <UploadDropzone onFileSelected={handleFile} />}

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
            <p className="font-medium text-[var(--color-foreground)]">Analyzing image…</p>
            <p className="text-sm text-[var(--color-foreground-muted)]">
              Running candidate-region detection. This is not a diagnosis.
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

        {status === "done" && result && imageUrl && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-[var(--color-foreground)]">Result</h2>
              {result.is_demo_data && <DemoDataBadge />}
            </div>

            <ReviewHandoffBanner state={handoff.state} onRetry={handoff.retry} />

            <OverlayImage
              src={imageUrl}
              alt="Uploaded laparoscopic frame with AI-highlighted candidate regions"
              regions={result.regions}
            />

            <div className="grid gap-3 sm:grid-cols-2">
              {result.regions.map((region) => (
                <div
                  key={region.id}
                  className="rounded-lg border border-[var(--color-border)] px-4 py-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[var(--color-foreground)]">
                      {ANATOMICAL_REGION_LABELS[region.anatomical_region]}
                    </span>
                    <span className="tabular-nums text-sm text-[var(--color-foreground-muted)]">
                      {Math.round(region.confidence * 100)}% confidence
                    </span>
                  </div>
                </div>
              ))}
              {result.regions.length === 0 && (
                <p className="text-sm text-[var(--color-foreground-muted)]">
                  No candidate regions detected in this image.
                </p>
              )}
            </div>

            <SecondLookAlert count={secondLookCount} />
            <Disclaimer />

            <Button variant="secondary" onClick={reset}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Analyze another image
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
