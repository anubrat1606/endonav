"use client";

import { useEffect, useState } from "react";
import { getModelInfo } from "@/lib/api";
import type { ModelInfo } from "@/lib/types";

const STATS = [
  { key: "precision" as const, label: "Precision", suffix: "" },
  { key: "recall" as const, label: "Recall", suffix: "" },
  { key: "map_50" as const, label: "mAP@0.5", suffix: "" },
];

/**
 * Real held-out test-split metrics from GET /model-info — deliberately not a marketing stat
 * strip. These numbers are modest (see docs/EVALUATION.md) and shown as-is, framed honestly,
 * because the project's whole positioning depends on not overclaiming. Renders nothing if the
 * backend is unreachable or no checkpoint is loaded, rather than showing a placeholder number.
 */
export function EvaluationStats() {
  const [info, setInfo] = useState<ModelInfo | null>(null);

  useEffect(() => {
    let cancelled = false;
    getModelInfo()
      .then((data) => {
        if (!cancelled) setInfo(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (!info || !info.metrics) return null;
  const metrics = info.metrics;

  return (
    <div className="border-y border-[var(--color-border)] bg-[var(--color-muted)]">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-foreground-muted)]">
          Real evaluation — held-out test split, {metrics.test_images} images
        </p>
        <div className="mt-4 grid grid-cols-3 gap-6 sm:gap-10">
          {STATS.map((stat) => (
            <div key={stat.key}>
              <div className="font-serif text-3xl text-[var(--color-foreground)] sm:text-4xl">
                {(metrics[stat.key] * 100).toFixed(1)}
                <span className="text-lg text-[var(--color-foreground-muted)]">%</span>
              </div>
              <div className="mt-1 text-sm text-[var(--color-foreground-muted)]">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 max-w-2xl text-sm text-[var(--color-foreground-muted)]">
          These numbers are modest by design — a small research dataset, reported honestly rather
          than a headline figure. In line with published work on this dataset; see{" "}
          <a
            href="https://github.com/anubrat1606/endonav/blob/main/docs/EVALUATION.md"
            className="underline underline-offset-2 hover:text-[var(--color-foreground)]"
          >
            full evaluation
          </a>
          .
        </p>
      </div>
    </div>
  );
}
