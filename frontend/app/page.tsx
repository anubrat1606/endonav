import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ScanSearch, Route, Eye } from "lucide-react";
import { Disclaimer } from "@/components/Disclaimer";
import { Button } from "@/components/Button";
import { EvaluationStats } from "@/components/EvaluationStats";

const STAGES = [
  {
    icon: ScanSearch,
    stage: "01",
    title: "Detect",
    body: "A fine-tuned detector highlights candidate suspicious regions in a single laparoscopic frame, for clinician review.",
  },
  {
    icon: Route,
    stage: "02",
    title: "Track",
    body: "Across a short clip, the same region is tracked and deduplicated — counted once, not once per frame it happens to appear in.",
  },
  {
    icon: Eye,
    stage: "03",
    title: "Map & flag",
    body: "Distinct regions roll up into a procedure-level map, with a second-look flag on anything worth a closer look.",
  },
];

export default function LandingPage() {
  return (
    <div>
      {/* Hero — asymmetric split, not centered */}
      <section className="bg-grid border-b border-[var(--color-border)]">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-[var(--color-secondary)]">
              Research prototype — GLENDA + ENID datasets
            </p>
            <h1 className="mt-4 font-serif text-4xl leading-[1.1] text-[var(--color-foreground)] sm:text-5xl lg:text-6xl">
              Reading a procedure,
              <br />
              <em className="italic text-[var(--color-primary)]">not just a frame.</em>
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-[var(--color-foreground-muted)]">
              EndoNav highlights candidate suspicious regions in laparoscopic imagery, tracks
              them across a procedure so the same region isn&apos;t counted twice, and turns that
              into a map a clinician can actually review.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link href="/analyze">
                <Button>
                  Try the analyzer
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
              <Link
                href="/procedure-map"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-foreground)] underline decoration-[var(--color-border-strong)] underline-offset-4 hover:decoration-[var(--color-primary)]"
              >
                Try procedure mapping
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="relative">
            <div
              className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-2"
              style={{ boxShadow: "var(--shadow-card)" }}
            >
              <div className="relative aspect-video overflow-hidden rounded-lg">
                <Image
                  src="/hero-detection-v2.jpg"
                  alt="Real EndoNav detections on a held-out test frame, showing candidate suspicious regions highlighted at up to 82% confidence"
                  fill
                  className="object-cover"
                  priority
                />
              </div>
            </div>
            <p className="mt-3 text-center text-xs text-[var(--color-foreground-muted)]">
              Real output — held-out test frame, not seen during training
            </p>
          </div>
        </div>
      </section>

      <EvaluationStats />

      {/* Pipeline stages */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <h2 className="font-serif text-2xl text-[var(--color-foreground)] sm:text-3xl">
          How it works
        </h2>
        <div className="mt-10 grid gap-10 sm:grid-cols-3 sm:gap-8">
          {STAGES.map((s, i) => (
            <div key={s.stage} className="relative">
              <div className="flex items-center gap-3">
                <span className="font-serif text-sm text-[var(--color-border-strong)]">
                  {s.stage}
                </span>
                <div className="h-px flex-1 bg-[var(--color-border)]" />
                <s.icon className="h-5 w-5 text-[var(--color-primary)]" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-lg font-medium text-[var(--color-foreground)]">
                {s.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--color-foreground-muted)]">
                {s.body}
              </p>
              {i < STAGES.length - 1 && (
                <ArrowRight
                  className="absolute -right-6 top-1 hidden h-4 w-4 text-[var(--color-border-strong)] sm:block"
                  aria-hidden="true"
                />
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Honest positioning — editorial pull-quote, not a marketing claim */}
      <section className="border-y border-[var(--color-border)] bg-[var(--color-muted)]">
        <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
          <p className="font-serif text-xl italic leading-relaxed text-[var(--color-foreground)] sm:text-2xl">
            &ldquo;Detecting endometriosis-like regions in laparoscopic imagery is already an
            active, published research area — including in real time, during actual
            surgery.&rdquo;
          </p>
          <p className="mt-6 text-sm leading-relaxed text-[var(--color-foreground-muted)]">
            We don&apos;t claim to be first at detection. What we didn&apos;t find in the
            literature we reviewed: tracking a region across a procedure, deduplicating it, and
            rolling it into a map — that combination is EndoNav&apos;s actual contribution. See{" "}
            <a
              href="https://github.com/anubrat1606/endonav/blob/main/docs/RESEARCH.md"
              className="underline underline-offset-2 hover:text-[var(--color-foreground)]"
            >
              the full literature comparison
            </a>
            .
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <Disclaimer />
      </div>
    </div>
  );
}
