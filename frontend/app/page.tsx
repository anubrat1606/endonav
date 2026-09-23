import Link from "next/link";
import { ArrowRight, ScanSearch, Route, Eye } from "lucide-react";
import { Disclaimer } from "@/components/Disclaimer";
import { Button } from "@/components/Button";

const BENEFITS = [
  {
    icon: ScanSearch,
    title: "Candidate region detection",
    body: "AI-assisted highlighting of candidate suspicious regions in a laparoscopic image, for clinician review.",
  },
  {
    icon: Route,
    title: "Procedure-level mapping",
    body: "Detections are tracked across a procedure and aggregated into a visual, anatomical-region summary — not just a single-frame verdict.",
  },
  {
    icon: Eye,
    title: "Second-look workflow",
    body: "Flags candidate regions worth a closer look, framed as decision support — the clinician always makes the call.",
  },
];

export default function LandingPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-24">
      <div className="text-center">
        <h1 className="text-4xl font-semibold tracking-tight text-[var(--color-foreground)] sm:text-5xl">
          EndoNav
        </h1>
        <p className="mt-3 text-lg text-[var(--color-foreground)]/80 sm:text-xl">
          AI-assisted laparoscopic endometriosis mapping
        </p>
        <p className="mx-auto mt-6 max-w-2xl text-base text-[var(--color-foreground)]/70">
          A student research prototype that analyzes laparoscopic imagery, highlights candidate
          suspicious regions for clinician review, and aggregates them into a procedure-level
          map — built on the public GLENDA dataset.
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/analyze">
            <Button>
              Try the analyzer
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </Link>
          <Link href="/procedure-map">
            <Button variant="secondary">View a sample procedure map</Button>
          </Link>
        </div>
      </div>

      <div className="mt-16 grid gap-6 sm:grid-cols-3">
        {BENEFITS.map((b) => (
          <div
            key={b.title}
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)] p-5"
          >
            <b.icon className="h-6 w-6 text-[var(--color-primary)]" aria-hidden="true" />
            <h2 className="mt-3 text-base font-semibold text-[var(--color-foreground)]">
              {b.title}
            </h2>
            <p className="mt-1.5 text-sm text-[var(--color-foreground)]/70">{b.body}</p>
          </div>
        ))}
      </div>

      <Disclaimer className="mt-16" />
    </div>
  );
}
