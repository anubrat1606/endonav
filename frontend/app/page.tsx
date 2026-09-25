import Link from "next/link";
import { ArrowRight, ChevronDown, Gauge, ShieldCheck, Stethoscope } from "lucide-react";
import { Disclaimer } from "@/components/Disclaimer";
import { HeroScanner } from "@/components/landing/HeroScanner";
import { MetricsBand } from "@/components/landing/MetricsBand";
import { DedupStory, DoctorInTheLoop, HowItWorks } from "@/components/landing/Sections";
import { Reveal } from "@/components/landing/Reveal";
import styles from "@/components/landing/landing.module.css";

const HEADLINE_1 = ["Reading", "a", "procedure,"];
const HEADLINE_2 = ["not", "just", "a", "frame."];

const PROOF = [
  { icon: Gauge, text: "~40–90 ms per frame, measured" },
  { icon: Stethoscope, text: "Doctor-in-the-loop by design" },
  { icon: ShieldCheck, text: "Honest metrics, published" },
];

function Words({ words, startMs, className = "" }: { words: string[]; startMs: number; className?: string }) {
  return (
    <>
      {words.map((w, i) => (
        <span key={`${w}-${i}`} className={styles.word}>
          <span
            className={`${styles.wordInner} ${className}`}
            style={{ animationDelay: `${startMs + i * 70}ms` }}
          >
            {w}
            {i < words.length - 1 ? " " : ""}
          </span>
        </span>
      ))}
    </>
  );
}

export default function LandingPage() {
  return (
    <div>
      {/* ---------------------------------------------------------------- Hero (dark stage) */}
      <div className={styles.stage}>
        <section className="relative overflow-hidden">
          <div className="relative z-10 mx-auto grid max-w-7xl px-4 pb-10 pt-16 sm:px-6 sm:pt-20 lg:min-h-[calc(100dvh-4.5rem)] lg:grid-cols-[1fr_1fr] lg:items-center lg:px-8 lg:py-0">
            <div className="max-w-xl">
              <div
                className={`${styles.fadeUp} inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-[#cfe3de]`}
              >
                <span className={styles.liveDot} />
                Research prototype · GLENDA + ENID datasets
              </div>

              <h1 className="mt-7 text-[2.75rem] leading-[1.02] tracking-tight text-[#eef5f2] sm:text-6xl lg:text-7xl">
                <span className="block">
                  <Words words={HEADLINE_1} startMs={120} />
                </span>
                <span className="block italic">
                  <Words words={HEADLINE_2} startMs={380} className={styles.gradientText} />
                </span>
              </h1>

              <p
                className={`${styles.fadeUp} mt-7 max-w-lg text-lg leading-relaxed text-[#a9bfb9]`}
                style={{ animationDelay: "700ms" }}
              >
                EndoNav highlights candidate endometriosis regions in laparoscopic imagery,
                tracks each one across the procedure so it&apos;s counted once, and hands a
                clinician a map to review — never a diagnosis.
              </p>

              <div
                className={`${styles.fadeUp} mt-9 flex flex-wrap items-center gap-3`}
                style={{ animationDelay: "850ms" }}
              >
                <Link
                  href="/analyze"
                  className={`${styles.ctaPrimary} inline-flex min-h-12 items-center gap-2 rounded-full px-6 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9be3d6]`}
                >
                  Try the analyzer
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/live"
                  className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/15 bg-white/[0.03] px-6 text-sm font-medium text-[#e8f1ee] transition-colors duration-200 hover:border-white/30 hover:bg-white/[0.07] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9be3d6]"
                >
                  Watch live analysis
                </Link>
              </div>

              <ul
                className={`${styles.fadeUp} mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm text-[#8fa9a2]`}
                style={{ animationDelay: "1000ms" }}
              >
                {PROOF.map((p) => (
                  <li key={p.text} className="flex items-center gap-2">
                    <p.icon className="h-4 w-4 text-[#4fbdb0]" aria-hidden="true" />
                    {p.text}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <HeroScanner />

          <div
            className={`${styles.scanHint} absolute bottom-6 left-1/2 z-10 hidden -translate-x-1/2 text-[#6f8c85] lg:block`}
            aria-hidden="true"
          >
            <ChevronDown className="h-5 w-5" />
          </div>
        </section>

        <MetricsBand />
      </div>

      {/* ------------------------------------------------------------ Themed body sections */}
      <HowItWorks />
      <DedupStory />
      <DoctorInTheLoop />

      {/* Honest positioning — kept deliberately, reframed as an editorial pull-quote. */}
      <section className="border-t border-[var(--color-border)]">
        <Reveal className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
          <p className="font-serif text-2xl italic leading-snug text-[var(--color-foreground)] sm:text-3xl">
            &ldquo;Detecting endometriosis-like regions in laparoscopic imagery is already an
            active, published research area — including in real time, during surgery.&rdquo;
          </p>
          <p className="mx-auto mt-6 max-w-xl text-[15px] leading-relaxed text-[var(--color-foreground-muted)]">
            We don&apos;t claim to be first at detection. What we did not find in the literature
            we reviewed: tracking a region across a procedure, deduplicating it, and rolling it
            into a reviewable map — that combination is EndoNav&apos;s contribution.{" "}
            <a
              href="https://github.com/anubrat1606/endonav/blob/main/docs/RESEARCH.md"
              className="font-medium text-[var(--color-primary)] underline underline-offset-4"
            >
              Read the literature comparison
            </a>
            .
          </p>
        </Reveal>
      </section>

      {/* Closing CTA */}
      <section className="px-4 pb-16 sm:px-6 lg:px-8">
        <Reveal className={`${styles.stage} mx-auto max-w-7xl overflow-hidden rounded-[2rem] px-6 py-16 text-center sm:px-12 sm:py-20`}>
          <h2 className="mx-auto max-w-2xl text-3xl text-[#eef5f2] sm:text-5xl">
            See it on a real held-out frame.
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-[#a9bfb9]">
            Upload an image, a clip, or open a case — every result is the real model, labelled
            honestly.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link
              href="/analyze"
              className={`${styles.ctaPrimary} inline-flex min-h-12 items-center gap-2 rounded-full px-6 text-sm font-semibold`}
            >
              Analyze an image
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/procedure-map"
              className="inline-flex min-h-12 items-center rounded-full border border-white/15 px-6 text-sm font-medium text-[#e8f1ee] transition-colors duration-200 hover:border-white/30 hover:bg-white/[0.06]"
            >
              Map a procedure
            </Link>
            <Link
              href="/cases"
              className="inline-flex min-h-12 items-center rounded-full border border-white/15 px-6 text-sm font-medium text-[#e8f1ee] transition-colors duration-200 hover:border-white/30 hover:bg-white/[0.06]"
            >
              Review cases
            </Link>
          </div>
        </Reveal>

        <div className="mx-auto mt-10 max-w-7xl">
          <Disclaimer />
        </div>
      </section>
    </div>
  );
}
