"use client";

import { useEffect, useRef, useState } from "react";
import { getModelInfo } from "@/lib/api";
import type { ModelInfo } from "@/lib/types";

/**
 * Real held-out metrics from GET /model-info, counted up once when scrolled into view.
 * Stat tiles, not a chart: one number per metric, the published baseline as plain text beside
 * it. The comparison is indicative only — HAFF-Net used 5-fold CV, we use one held-out split
 * (docs/EVALUATION.md) — and the caption says so. Renders nothing if no real metrics exist.
 */

const PUBLISHED = { recall: 0.268, map_50: 0.29 }; // HAFF-Net, GLENDA lesion subset (RESEARCH.md)

function useCountUp(target: number, run: boolean, duration = 1400) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!run) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const start = performance.now();
    const step = (now: number) => {
      const p = reduce ? 1 : Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      setValue(target * eased);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, run, duration]);
  return value;
}

function Tile({
  label,
  value,
  format,
  run,
  note,
}: {
  label: string;
  value: number;
  format: (v: number) => string;
  run: boolean;
  note?: string;
}) {
  const shown = useCountUp(value, run);
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5 sm:p-6">
      <div className="text-xs font-medium uppercase tracking-wider text-[#8aa39c]">{label}</div>
      <div className="mt-3 font-serif text-4xl tabular-nums text-[#e8f1ee] sm:text-5xl">
        {format(shown)}
      </div>
      {note && <div className="mt-2 text-sm text-[#9fb5af]">{note}</div>}
    </div>
  );
}

export function MetricsBand() {
  const ref = useRef<HTMLDivElement>(null);
  const [info, setInfo] = useState<ModelInfo | null>(null);
  const [failed, setFailed] = useState(false);
  const [run, setRun] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getModelInfo()
      .then((d) => {
        if (!cancelled) setInfo(d);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || !info?.metrics) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setRun(true);
          io.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [info]);

  // No real metrics (backend down / no checkpoint) -> show nothing rather than a guess. While
  // loading, hold the band's space so the sections below don't jump when it arrives.
  if (failed || (info && !info.metrics)) return null;
  if (!info?.metrics) {
    return (
      <div className="mx-auto max-w-7xl px-4 pb-20 pt-4 sm:px-6 lg:px-8" aria-hidden="true">
        <div className="h-[92px]" />
        <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-[148px] animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.02] motion-reduce:animate-none" />
          ))}
        </div>
      </div>
    );
  }
  const m = info.metrics;
  const pct = (v: number) => `${(v * 100).toFixed(1)}%`;

  return (
    <div ref={ref} className="mx-auto max-w-7xl px-4 pb-20 pt-4 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#4fbdb0]">
            Measured, not marketed
          </p>
          <h2 className="mt-3 max-w-xl text-3xl text-[#e8f1ee] sm:text-4xl">
            Held-out test split, reported exactly as it came out.
          </h2>
        </div>
        <p className="max-w-sm text-sm leading-relaxed text-[#9fb5af]">
          {m.test_images} unseen images, {m.test_instances} lesion instances. Checkpoint{" "}
          <span className="font-mono text-[#cfe3de]">{info.checkpoint_name}</span>.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Tile label="Precision" value={m.precision} format={pct} run={run} />
        <Tile
          label="Recall"
          value={m.recall}
          format={pct}
          run={run}
          note={`Published HAFF-Net: ${pct(PUBLISHED.recall)}`}
        />
        <Tile
          label="mAP@0.5"
          value={m.map_50}
          format={(v) => v.toFixed(3)}
          run={run}
          note={`Published HAFF-Net: ${PUBLISHED.map_50.toFixed(2)}`}
        />
        <Tile label="mAP@0.5:0.95" value={m.map_50_95} format={(v) => v.toFixed(3)} run={run} />
      </div>

      <p className="mt-5 max-w-3xl text-sm leading-relaxed text-[#8aa39c]">
        In line with the best published work on this dataset — and modest in absolute terms,
        which is exactly why every output is a <em>candidate</em> for clinician review. Baseline is
        indicative, not head-to-head: HAFF-Net reports 5-fold cross-validation; we report one
        held-out split.
      </p>
    </div>
  );
}
