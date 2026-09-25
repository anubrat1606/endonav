import Link from "next/link";
import { ArrowRight, Eye, FileCheck2, ScanSearch, Stethoscope, BellRing, Route } from "lucide-react";
import { Reveal } from "./Reveal";
import styles from "./landing.module.css";

/* ---------------------------------------------------------------------------------------- */
/* How it works — three stages, each with a micro-visual that shows the mechanism.           */
/* ---------------------------------------------------------------------------------------- */

function DetectVisual() {
  return (
    <svg viewBox="0 0 200 120" className="h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id="dv-blob" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.35" />
          <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0" />
        </radialGradient>
      </defs>
      {[20, 34, 48, 62, 76, 90, 104].map((y, i) => (
        <path
          key={y}
          d={`M0 ${y} C 50 ${y - 6 + (i % 2) * 8}, 110 ${y + 8}, 200 ${y - 4}`}
          stroke="var(--color-border-strong)"
          strokeWidth="1"
          fill="none"
          opacity="0.6"
        />
      ))}
      <circle cx="112" cy="60" r="30" fill="url(#dv-blob)" />
      <rect
        className={styles.drawBox}
        x="80"
        y="30"
        width="64"
        height="60"
        rx="6"
        fill="none"
        stroke="var(--color-primary)"
        strokeWidth="2.5"
      />
    </svg>
  );
}

function TrackVisual() {
  return (
    <svg viewBox="0 0 200 120" className="h-full w-full" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <rect
          key={i}
          x={14 + i * 14}
          y={14 + i * 8}
          width="150"
          height="88"
          rx="8"
          fill="var(--color-card)"
          stroke="var(--color-border-strong)"
          opacity={0.5 + i * 0.25}
        />
      ))}
      <path
        d="M 20 70 C 70 20, 120 110, 180 50"
        stroke="var(--color-primary)"
        strokeWidth="1.5"
        strokeDasharray="4 5"
        fill="none"
        opacity="0.7"
      />
      <circle className={styles.trackDot} r="7" fill="var(--color-primary)" />
      <text x="128" y="112" fontSize="11" fill="var(--color-foreground-muted)">
        same region · 1 track
      </text>
    </svg>
  );
}

function MapVisual() {
  const rows = [
    { label: "Peritoneum", w: 0.8 },
    { label: "Ovary (L)", w: 0.45 },
    { label: "Ovary (R)", w: 0.2 },
  ];
  return (
    <div className="flex h-full flex-col justify-center gap-3 px-2" aria-hidden="true">
      {rows.map((r, i) => (
        <div key={r.label} className="flex items-center gap-3 text-xs text-[var(--color-foreground-muted)]">
          <span className="w-20 shrink-0">{r.label}</span>
          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--color-muted)]">
            <div
              className={`${styles.bar} h-full rounded-full bg-[var(--color-primary)]`}
              style={{ width: `${r.w * 100}%`, animationDelay: `${300 + i * 150}ms` }}
            />
          </div>
        </div>
      ))}
      <span className="mt-1 inline-flex w-fit items-center gap-1.5 rounded-full border border-amber-400/60 px-2.5 py-1 text-[11px] font-medium text-amber-700 dark:text-amber-300">
        <Eye className="h-3 w-3" aria-hidden="true" />
        Second look flagged
      </span>
    </div>
  );
}

const STAGES = [
  {
    n: "01",
    icon: ScanSearch,
    title: "Detect",
    body: "A fine-tuned YOLOv8n highlights candidate suspicious regions in each frame — about 40–90 ms per frame once warm, measured.",
    Visual: DetectVisual,
  },
  {
    n: "02",
    icon: Route,
    title: "Track",
    body: "The same region seen across many frames is followed as one track, so it's counted once — not once per frame it happens to appear in.",
    Visual: TrackVisual,
  },
  {
    n: "03",
    icon: Eye,
    title: "Map & flag",
    body: "Distinct regions roll up into a procedure-level map, with a second-look flag on anything worth a closer clinical look.",
    Visual: MapVisual,
  },
];

export function HowItWorks() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 lg:py-32">
      <Reveal>
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-[var(--color-secondary)]">
          How it works
        </p>
        <h2 className="mt-3 max-w-2xl text-3xl text-[var(--color-foreground)] sm:text-5xl">
          From a stream of frames to one map a clinician can review.
        </h2>
      </Reveal>

      <div className="mt-14 grid gap-5 md:grid-cols-3">
        {STAGES.map((s, i) => (
          <Reveal key={s.n} delayMs={i * 120}>
            <div className="group h-full rounded-3xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 transition-shadow duration-300 hover:shadow-[var(--shadow-card)]">
              <div className="h-36 rounded-2xl bg-[var(--color-muted)] p-3">
                <s.Visual />
              </div>
              <div className="mt-6 flex items-center gap-3">
                <span className="font-mono text-xs text-[var(--color-foreground-muted)]">{s.n}</span>
                <s.icon className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
              </div>
              <h3 className="mt-2 text-2xl text-[var(--color-foreground)]">{s.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[var(--color-foreground-muted)]">
                {s.body}
              </p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------------------------------- */
/* Dedup story — the one measured tracking result, told visually.                           */
/* ---------------------------------------------------------------------------------------- */

export function DedupStory() {
  return (
    <section className="border-y border-[var(--color-border)] bg-[var(--color-muted)]">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-24 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:px-8 lg:py-28">
        <Reveal>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-[var(--color-secondary)]">
            Why tracking matters
          </p>
          <h2 className="mt-3 text-3xl text-[var(--color-foreground)] sm:text-5xl">
            One region.
            <br />
            <em className="italic text-[var(--color-primary)]">Not twenty alerts.</em>
          </h2>
          <p className="mt-6 max-w-lg text-[17px] leading-relaxed text-[var(--color-foreground-muted)]">
            A per-frame detector fires every time a lesion is in view. On our demo clip that was{" "}
            <strong className="text-[var(--color-foreground)]">20 raw detections</strong> — all of
            the same region. EndoNav&apos;s tracker collapsed them into{" "}
            <strong className="text-[var(--color-foreground)]">1 distinct region</strong>.
          </p>
          <p className="mt-4 text-sm text-[var(--color-foreground-muted)]">
            Measured on the demo clip (real GLENDA frame, simulated camera motion). No formal
            tracking-accuracy metric yet — see the evaluation notes.
          </p>
        </Reveal>

        <Reveal delayMs={150}>
          <div className="flex flex-col items-stretch gap-6 sm:flex-row sm:items-center">
            <div className="flex-1 rounded-3xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
              <div className="text-xs font-medium uppercase tracking-wider text-[var(--color-foreground-muted)]">
                Per-frame detector
              </div>
              <div className="mt-4 grid grid-cols-5 gap-1.5">
                {Array.from({ length: 20 }).map((_, i) => (
                  <div
                    key={i}
                    className={`${styles.alertCell} relative aspect-square rounded-md border border-amber-400/70 bg-amber-400/10`}
                    style={{ animationDelay: `${i * 60}ms` }}
                  >
                    <span className="absolute inset-[28%] rounded-sm border border-amber-500/80" />
                  </div>
                ))}
              </div>
              <div className="mt-4 font-serif text-3xl tabular-nums text-[var(--color-foreground)]">
                20 <span className="text-base text-[var(--color-foreground-muted)]">alerts</span>
              </div>
            </div>

            <ArrowRight
              className="mx-auto h-6 w-6 rotate-90 text-[var(--color-border-strong)] sm:rotate-0"
              aria-hidden="true"
            />

            <div className="flex-1 rounded-3xl border border-[var(--color-primary)]/40 bg-[var(--color-card)] p-5">
              <div className="text-xs font-medium uppercase tracking-wider text-[var(--color-primary)]">
                EndoNav
              </div>
              <div className="mt-4 grid aspect-[5/4] place-items-center rounded-xl bg-[var(--color-muted)]">
                <div
                  className={`${styles.mergedRegion} grid h-20 w-20 place-items-center rounded-2xl border-2 border-[var(--color-primary)] bg-[var(--color-primary)]/10`}
                >
                  <span className="font-mono text-xs font-semibold text-[var(--color-primary)]">
                    R-01
                  </span>
                </div>
              </div>
              <div className="mt-4 font-serif text-3xl tabular-nums text-[var(--color-foreground)]">
                1 <span className="text-base text-[var(--color-foreground-muted)]">region</span>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------------------------------- */
/* Doctor in the loop — the case workflow.                                                  */
/* ---------------------------------------------------------------------------------------- */

const FLOW = [
  { icon: ScanSearch, title: "AI detects", body: "Candidate regions attached to the case — never sent onward on their own." },
  { icon: Stethoscope, title: "Doctor decides", body: "Confirm, edit, or reject each finding. The AI's original output is kept for audit." },
  { icon: FileCheck2, title: "Patient informed", body: "A plain-language report built only from doctor-verified findings." },
  { icon: BellRing, title: "Follow-up tracked", body: "Next step and due date live on the case, so nothing gets lost." },
];

export function DoctorInTheLoop() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 lg:py-32">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-[var(--color-secondary)]">
              Doctor in the loop, by design
            </p>
            <h2 className="mt-3 max-w-2xl text-3xl text-[var(--color-foreground)] sm:text-5xl">
              The AI suggests. A clinician decides.
            </h2>
          </div>
          <Link
            href="/cases"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border-strong)] px-5 py-2.5 text-sm font-medium text-[var(--color-foreground)] transition-colors duration-200 hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
          >
            Open the review dashboard
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </Reveal>

      <Reveal delayMs={100} className="mt-14">
        <div className={`${styles.flowTrack} mb-8 hidden h-px bg-[var(--color-border)] md:block`}>
          <div className={styles.flowPulse} />
        </div>
        <ol className="grid gap-5 md:grid-cols-4">
          {FLOW.map((f, i) => (
            <li key={f.title} className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-card)] p-6">
              <div className="flex items-center justify-between">
                <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[var(--color-primary)]/10">
                  <f.icon className="h-5 w-5 text-[var(--color-primary)]" aria-hidden="true" />
                </div>
                <span className="font-mono text-xs text-[var(--color-foreground-muted)]">0{i + 1}</span>
              </div>
              <h3 className="mt-5 text-xl text-[var(--color-foreground)]">{f.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[var(--color-foreground-muted)]">
                {f.body}
              </p>
            </li>
          ))}
        </ol>
      </Reveal>
    </section>
  );
}
