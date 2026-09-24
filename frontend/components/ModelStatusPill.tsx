"use client";

import { useEffect, useState } from "react";
import { getModelInfo } from "@/lib/api";
import type { ModelInfo } from "@/lib/types";

/**
 * Small live indicator of real backend/model state — not decorative. Reinforces the project's
 * honesty framing right in the nav: visitors can see at a glance whether they're looking at a
 * loaded model or the demo fallback, without digging into a result to find out.
 */
export function ModelStatusPill() {
  const [info, setInfo] = useState<ModelInfo | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getModelInfo()
      .then((data) => {
        if (!cancelled) setInfo(data);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (failed || !info) return null;

  const loaded = info.is_model_loaded;

  return (
    <span
      className="hidden items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-card)] px-2.5 py-1 text-xs font-medium text-[var(--color-foreground-muted)] sm:inline-flex"
      title={loaded ? `Checkpoint: ${info.checkpoint_name}` : "No checkpoint loaded — demo mode"}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${loaded ? "bg-[var(--color-accent)]" : "bg-[var(--color-border-strong)]"}`}
        aria-hidden="true"
      />
      {loaded ? "Model active" : "Demo mode"}
    </span>
  );
}
