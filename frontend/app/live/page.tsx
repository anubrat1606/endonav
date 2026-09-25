"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Play, Pause, RotateCcw, Zap } from "lucide-react";
import { UploadDropzone } from "@/components/UploadDropzone";
import { Disclaimer } from "@/components/Disclaimer";
import { DemoDataBadge } from "@/components/DemoDataBadge";
import { predictImage, ApiError } from "@/lib/api";
import { ANATOMICAL_REGION_LABELS, type DetectedRegion } from "@/lib/types";

const SAMPLE_INTERVAL_MS = 400;

export default function LivePage() {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [regions, setRegions] = useState<DetectedRegion[]>([]);
  const [isDemo, setIsDemo] = useState(false);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [frameCount, setFrameCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [videoError, setVideoError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const busyRef = useRef(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const captureAndSend = useCallback(async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.paused || video.ended || busyRef.current) return;
    if (video.videoWidth === 0) return;

    busyRef.current = true;
    const start = performance.now();
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      busyRef.current = false;
      return;
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          busyRef.current = false;
          return;
        }
        try {
          const frameFile = new File([blob], "frame.jpg", { type: "image/jpeg" });
          const result = await predictImage(frameFile);
          setRegions(result.regions);
          setIsDemo(result.is_demo_data);
          setLatencyMs(Math.round(performance.now() - start));
          setFrameCount((n) => n + 1);
          setError(null);
        } catch (err) {
          setError(err instanceof ApiError ? err.message : "Live analysis lost connection.");
        } finally {
          busyRef.current = false;
        }
      },
      "image/jpeg",
      0.85
    );
  }, []);

  useEffect(() => {
    if (isPlaying) {
      intervalRef.current = setInterval(captureAndSend, SAMPLE_INTERVAL_MS);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isPlaying, captureAndSend]);

  function handleFile(file: File) {
    setVideoUrl(URL.createObjectURL(file));
    setRegions([]);
    setFrameCount(0);
    setError(null);
    setVideoError(null);
  }

  function reset() {
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    setVideoUrl(null);
    setIsPlaying(false);
    setRegions([]);
    setFrameCount(0);
    setLatencyMs(null);
    setError(null);
    setVideoError(null);
    setIsDemo(false);
  }

  const secondLookActive = regions.some((r) => r.second_look_flag);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="text-2xl font-semibold text-[var(--color-foreground)] sm:text-3xl">
        Live analysis
      </h1>
      <p className="mt-2 max-w-2xl text-[var(--color-foreground-muted)]">
        Play a laparoscopic clip and EndoNav samples frames as it plays, sending each one to the
        real detector and drawing results live — a frame roughly every {SAMPLE_INTERVAL_MS}ms,
        not continuous per-frame video. Near-real-time, not real-time: the measured round-trip is
        shown below so you can see the actual latency, not a claim.
      </p>

      <div className="mt-8">
        {!videoUrl && (
          <UploadDropzone
            onFileSelected={handleFile}
            accept="video/mp4,video/quicktime"
            label="Drop a laparoscopic clip to analyze live"
            hint="MP4 or MOV. Playback drives sampling — press play to start."
          />
        )}

        {videoUrl && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm text-[var(--color-foreground-muted)]">
                <Zap
                  className={`h-4 w-4 ${isPlaying ? "text-[var(--color-accent)]" : ""}`}
                  aria-hidden="true"
                />
                {isPlaying
                  ? latencyMs !== null
                    ? `Live — ${latencyMs}ms round-trip, frame ${frameCount}`
                    : "Live — waiting for first result…"
                  : "Paused"}
              </div>
              {isDemo && <DemoDataBadge />}
            </div>

            <div className="relative overflow-hidden rounded-lg border border-[var(--color-border)] bg-black">
              <video
                ref={videoRef}
                src={videoUrl}
                className="block w-full"
                onSeeking={() => setRegions([])}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
                onError={() =>
                  setVideoError(
                    "This browser can't play this video file — the format or codec isn't supported. " +
                      "Try an MP4 encoded with H.264 (avc1); HEVC clips are not browser-playable."
                  )
                }
                controls
                playsInline
              />
              {videoError && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/80 px-6 text-center">
                  <p role="alert" className="text-sm text-white">
                    {videoError}
                  </p>
                </div>
              )}
              <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                {regions.map((region) => {
                  const left = region.bbox.x_min * 100;
                  const top = region.bbox.y_min * 100;
                  const width = (region.bbox.x_max - region.bbox.x_min) * 100;
                  const height = (region.bbox.y_max - region.bbox.y_min) * 100;
                  return (
                    <div
                      key={region.id}
                      className={`absolute rounded-sm border-2 transition-all duration-150 ${
                        region.second_look_flag
                          ? "border-amber-400"
                          : "border-[var(--color-accent)]"
                      }`}
                      style={{
                        left: `${left}%`,
                        top: `${top}%`,
                        width: `${width}%`,
                        height: `${height}%`,
                      }}
                    >
                      <span className="absolute -top-6 left-0 whitespace-nowrap rounded bg-black/80 px-1.5 py-0.5 text-xs font-medium text-white">
                        {Math.round(region.confidence * 100)}%
                      </span>
                    </div>
                  );
                })}
              </div>
              {!isPlaying && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/30">
                  <Play className="h-12 w-12 text-white/90" aria-hidden="true" />
                </div>
              )}
            </div>
            <canvas ref={canvasRef} className="hidden" />

            {secondLookActive && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-300"
              >
                <Zap className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                Second-look region currently in view — requires clinician review, not a finding.
              </div>
            )}

            {regions.length > 0 && (
              <ul className="flex flex-wrap gap-2 text-sm">
                {regions.map((r) => (
                  <li
                    key={r.id}
                    className="rounded-full border border-[var(--color-border)] px-3 py-1 text-[var(--color-foreground-muted)]"
                  >
                    {ANATOMICAL_REGION_LABELS[r.anatomical_region]} ·{" "}
                    {Math.round(r.confidence * 100)}%
                  </li>
                ))}
              </ul>
            )}

            {error && (
              <p role="alert" className="text-sm text-[var(--color-destructive)]">
                {error}
              </p>
            )}

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (isPlaying) {
                    videoRef.current?.pause();
                    return;
                  }
                  // play() returns a promise that rejects (unhandled, otherwise) when the
                  // browser can't decode this source — surface it via onError's state instead
                  // of letting it crash out as an unhandled rejection.
                  videoRef.current?.play().catch(() => {});
                }}
                disabled={!!videoError}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[var(--color-border-strong)] bg-[var(--color-card)] px-4 py-2 text-sm font-medium text-[var(--color-foreground)] hover:bg-[var(--color-muted)]"
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4" aria-hidden="true" />
                )}
                {isPlaying ? "Pause" : "Play"}
              </button>
              <button
                type="button"
                onClick={reset}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[var(--color-border-strong)] bg-[var(--color-card)] px-4 py-2 text-sm font-medium text-[var(--color-foreground)] hover:bg-[var(--color-muted)]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Choose another clip
              </button>
            </div>

            <Disclaimer />
          </div>
        )}
      </div>
    </div>
  );
}
