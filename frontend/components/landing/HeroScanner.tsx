"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./landing.module.css";

/**
 * Illustrative simulation of what EndoNav actually does — not patient data, not model output.
 * A scan sweeps an abstract tissue field; each pass re-detects the same regions, and the HUD
 * shows raw detections climbing while distinct regions stay put. That's the product's real
 * differentiator (tracking + dedup, see docs/EVALUATION.md "20 detections -> 1 track") shown as
 * motion rather than described in text.
 */

type RegionKind = "candidate" | "secondLook";

interface Region {
  id: string;
  kind: RegionKind;
  u: number;
  v: number;
  r: number;
  phase: number;
  lastHit: number;
  hits: number;
  trail: { x: number; y: number }[];
  lastTrail: number;
}

interface Stats {
  sweeps: number;
  raw: number;
  distinct: number;
  flagged: number;
}

const REGION_SEED = [
  { id: "R-01", kind: "candidate" as const, u: 0.26, v: 0.3, r: 0.085, phase: 0 },
  { id: "R-02", kind: "secondLook" as const, u: 0.58, v: 0.7, r: 0.1, phase: 1.7 },
  { id: "R-03", kind: "candidate" as const, u: 0.84, v: 0.24, r: 0.07, phase: 3.1 },
];

const SWEEP_MS = 4200;
const PAUSE_MS = 700;
const CYCLE_MS = SWEEP_MS + PAUSE_MS;

const TEAL = "79, 189, 176";
const MINT = "155, 227, 214";
const AMBER = "240, 164, 75";

const easeInOutSine = (x: number) => -(Math.cos(Math.PI * x) - 1) / 2;
const easeOutExpo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));

function freshRegions(): Region[] {
  return REGION_SEED.map((r) => ({
    ...r,
    lastHit: -Infinity,
    hits: 0,
    trail: [],
    lastTrail: 0,
  }));
}

export function HeroScanner() {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stats, setStats] = useState<Stats>({ sweeps: 0, raw: 0, distinct: 0, flagged: 0 });

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wide = window.matchMedia("(min-width: 1024px)");

    let width = 0;
    let height = 0;
    let dpr = 1;
    let regions = freshRegions();
    const statsNow: Stats = { sweeps: 0, raw: 0, distinct: 0, flagged: 0 };
    let clock = 0; // ms of *visible* time — pausing offscreen shouldn't make the scene jump
    let last = performance.now();
    let visible = true;
    let raf = 0;
    let lastCycle = -1;
    let prevBeamX = -Infinity;
    const pointer = { x: -9999, y: -9999, strength: 0 };

    const focusRect = () => {
      if (wide.matches) {
        return { x: width * 0.52, y: height * 0.1, w: width * 0.44, h: height * 0.64 };
      }
      return { x: width * 0.06, y: height * 0.08, w: width * 0.88, h: height * 0.58 };
    };

    const regionPos = (r: Region, tSec: number, f: ReturnType<typeof focusRect>) => {
      const dx = Math.sin(tSec * 0.13) * 0.035 + Math.sin(tSec * 0.047) * 0.02;
      const dy = Math.cos(tSec * 0.11) * 0.03;
      const wobX = Math.sin(tSec * 0.3 + r.phase) * 0.008;
      const wobY = Math.cos(tSec * 0.27 + r.phase) * 0.008;
      return {
        x: f.x + (r.u + dx + wobX) * f.w,
        y: f.y + (r.v + dy + wobY) * f.h,
        R: r.r * Math.min(f.w, f.h) * 1.05,
      };
    };

    const resize = () => {
      const rect = root.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduceMotion) drawFrame();
    };

    const noise = (x: number, y: number, t: number) =>
      Math.sin(x * 0.004 + t * 0.35 + y * 0.01) * 9 +
      Math.sin(x * 0.011 - t * 0.22 + y * 0.02) * 4 +
      Math.sin(x * 0.0021 + y * 0.003 + t * 0.1) * 13;

    const registerHit = (r: Region) => {
      r.lastHit = clock;
      statsNow.raw += 1;
      if (r.hits === 0) {
        statsNow.distinct += 1;
        if (r.kind === "secondLook") statsNow.flagged += 1;
      }
      r.hits += 1;
      setStats({ ...statsNow });
    };

    function drawFrame() {
      const t = clock / 1000;
      const f = focusRect();
      ctx!.clearRect(0, 0, width, height);

      const positions = regions.map((r) => regionPos(r, t, f));

      // --- Beam state -----------------------------------------------------------------
      const cycle = Math.floor(clock / CYCLE_MS);
      const phase = clock % CYCLE_MS;
      const active = !reduceMotion && phase < SWEEP_MS;
      const beamX = f.x + easeInOutSine(Math.min(phase / SWEEP_MS, 1)) * f.w;

      if (!reduceMotion && cycle !== lastCycle) {
        lastCycle = cycle;
        prevBeamX = -Infinity;
        statsNow.sweeps += 1;
        setStats({ ...statsNow });
      }

      // --- Tissue line field, lensed around each region --------------------------------
      const lines = Math.max(22, Math.min(48, Math.round(height / 16)));
      const gap = height / lines;
      const step = 10;
      const cols = Math.ceil((width + 40) / step) + 1;
      const pts = new Float32Array(cols * 2);

      for (let i = 0; i < lines; i++) {
        const base = (i + 0.5) * gap;
        for (let c = 0; c < cols; c++) {
          const x = -20 + c * step;
          let y = base + noise(x, base, t);
          for (let k = 0; k < positions.length; k++) {
            const p = positions[k];
            const dx = x - p.x;
            const dy = base - p.y;
            const fall = Math.exp(-(dx * dx + dy * dy) / (p.R * p.R * 4));
            y += (dy / Math.sqrt(dy * dy + 40)) * fall * p.R * 1.2;
          }
          if (pointer.strength > 0.01) {
            const dx = x - pointer.x;
            const dy = base - pointer.y;
            const fall = Math.exp(-(dx * dx + dy * dy) / (90 * 90));
            y += (dy / Math.sqrt(dy * dy + 40)) * fall * 34 * pointer.strength;
          }
          pts[c * 2] = x;
          pts[c * 2 + 1] = y;
        }

        ctx!.beginPath();
        ctx!.moveTo(pts[0], pts[1]);
        for (let c = 1; c < cols; c++) ctx!.lineTo(pts[c * 2], pts[c * 2 + 1]);
        ctx!.strokeStyle = `rgba(${MINT}, 0.085)`;
        ctx!.lineWidth = 1;
        ctx!.stroke();

        if (active) {
          ctx!.save();
          ctx!.beginPath();
          ctx!.rect(beamX - 160, f.y - 20, 164, f.h + 40);
          ctx!.clip();
          const grad = ctx!.createLinearGradient(beamX - 160, 0, beamX, 0);
          grad.addColorStop(0, `rgba(${MINT}, 0)`);
          grad.addColorStop(1, `rgba(${MINT}, 0.6)`);
          ctx!.beginPath();
          ctx!.moveTo(pts[0], pts[1]);
          for (let c = 1; c < cols; c++) ctx!.lineTo(pts[c * 2], pts[c * 2 + 1]);
          ctx!.strokeStyle = grad;
          ctx!.lineWidth = 1.2;
          ctx!.stroke();
          ctx!.restore();
        }
      }

      // --- Region glows (abstract anomalies, deliberately non-anatomical) ---------------
      regions.forEach((r, k) => {
        const p = positions[k];
        const rgb = r.kind === "secondLook" ? AMBER : TEAL;
        const sinceHit = clock - r.lastHit;
        const boost = sinceHit < 1200 ? 1 - sinceHit / 1200 : 0;
        const pulse = 0.5 + 0.5 * Math.sin(t * 1.6 + r.phase);
        const g = ctx!.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.R * 2);
        g.addColorStop(0, `rgba(${rgb}, ${0.16 + 0.06 * pulse + 0.2 * boost})`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx!.fillStyle = g;
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, p.R * 2, 0, Math.PI * 2);
        ctx!.fill();
      });

      // --- Focus frame: instrument corner brackets ---------------------------------------
      ctx!.strokeStyle = `rgba(${MINT}, 0.32)`;
      ctx!.lineWidth = 1.5;
      const arm = 18;
      const corners: [number, number, number, number][] = [
        [f.x, f.y, 1, 1],
        [f.x + f.w, f.y, -1, 1],
        [f.x, f.y + f.h, 1, -1],
        [f.x + f.w, f.y + f.h, -1, -1],
      ];
      corners.forEach(([cx, cy, sx, sy]) => {
        ctx!.beginPath();
        ctx!.moveTo(cx + sx * arm, cy);
        ctx!.lineTo(cx, cy);
        ctx!.lineTo(cx, cy + sy * arm);
        ctx!.stroke();
      });

      // --- Beam ------------------------------------------------------------------------
      if (active) {
        const band = ctx!.createLinearGradient(beamX - 130, 0, beamX, 0);
        band.addColorStop(0, `rgba(${TEAL}, 0)`);
        band.addColorStop(1, `rgba(${TEAL}, 0.14)`);
        ctx!.fillStyle = band;
        ctx!.fillRect(beamX - 130, f.y, 130, f.h);

        ctx!.save();
        ctx!.shadowColor = `rgba(${MINT}, 0.9)`;
        ctx!.shadowBlur = 14;
        ctx!.strokeStyle = `rgba(${MINT}, 0.95)`;
        ctx!.lineWidth = 1.5;
        ctx!.beginPath();
        ctx!.moveTo(beamX, f.y - 6);
        ctx!.lineTo(beamX, f.y + f.h + 6);
        ctx!.stroke();
        ctx!.restore();

        // Crossing detection: the moment the beam passes a region, it's "detected" again.
        regions.forEach((r, k) => {
          const px = positions[k].x;
          if (prevBeamX < px && beamX >= px) registerHit(r);
        });
        prevBeamX = beamX;
      }

      // --- Tracks: trail of where each region has been, proving it's the same region ------
      regions.forEach((r, k) => {
        if (r.hits === 0) return;
        const p = positions[k];
        if (clock - r.lastTrail > 220) {
          r.trail.push({ x: p.x, y: p.y });
          if (r.trail.length > 44) r.trail.shift();
          r.lastTrail = clock;
        }
        const rgb = r.kind === "secondLook" ? AMBER : TEAL;
        r.trail.forEach((pt, i) => {
          const a = (i / r.trail.length) * 0.75;
          ctx!.fillStyle = `rgba(${rgb}, ${a})`;
          ctx!.beginPath();
          ctx!.arc(pt.x, pt.y, 1.8, 0, Math.PI * 2);
          ctx!.fill();
        });
      });

      // --- Detection boxes (persist between sweeps = tracked, not re-counted) ----------
      regions.forEach((r, k) => {
        if (r.hits === 0) return;
        const p = positions[k];
        const age = clock - r.lastHit;
        const pop = easeOutExpo(Math.min(age / 520, 1));
        const scale = 1.4 - 0.4 * pop;
        const alpha = age < 900 ? 1 : Math.max(0.55, 1 - ((age - 900) / 3000) * 0.45);
        const half = p.R * 1.1 * scale;
        const rgb = r.kind === "secondLook" ? AMBER : TEAL;

        if (age < 700) {
          const q = age / 700;
          ctx!.strokeStyle = `rgba(${rgb}, ${(1 - q) * 0.55})`;
          ctx!.lineWidth = 1;
          ctx!.beginPath();
          ctx!.arc(p.x, p.y, half * (1 + q * 0.8), 0, Math.PI * 2);
          ctx!.stroke();
        }

        ctx!.strokeStyle = `rgba(${rgb}, ${alpha * 0.22})`;
        ctx!.lineWidth = 1;
        ctx!.strokeRect(p.x - half, p.y - half, half * 2, half * 2);

        ctx!.strokeStyle = `rgba(${rgb}, ${alpha})`;
        ctx!.lineWidth = 2;
        const a = half * 0.42;
        const bx = [
          [p.x - half, p.y - half, 1, 1],
          [p.x + half, p.y - half, -1, 1],
          [p.x - half, p.y + half, 1, -1],
          [p.x + half, p.y + half, -1, -1],
        ];
        bx.forEach(([cx, cy, sx, sy]) => {
          ctx!.beginPath();
          ctx!.moveTo(cx + sx * a, cy);
          ctx!.lineTo(cx, cy);
          ctx!.lineTo(cx, cy + sy * a);
          ctx!.stroke();
        });

        const label = `${r.id} · ${r.kind === "secondLook" ? "second look" : "candidate"}`;
        ctx!.font = "600 12px ui-sans-serif, system-ui, -apple-system, sans-serif";
        const tw = ctx!.measureText(label).width;
        const lx = Math.max(4, Math.min(p.x - half, width - (tw + 16) - 4));
        const ly = p.y - half - 26;
        ctx!.globalAlpha = alpha;
        ctx!.fillStyle = `rgba(${rgb}, 0.95)`;
        ctx!.beginPath();
        ctx!.roundRect(lx, ly, tw + 16, 20, 5);
        ctx!.fill();
        ctx!.fillStyle = r.kind === "secondLook" ? "#2a1600" : "#03201b";
        ctx!.fillText(label, lx + 8, ly + 14);
        ctx!.globalAlpha = 1;
      });
    }

    const tick = (now: number) => {
      const dt = Math.min(now - last, 64);
      last = now;
      if (visible && !document.hidden) {
        clock += dt;
        pointer.strength *= 0.94;
        drawFrame();
      }
      raf = requestAnimationFrame(tick);
    };

    const onPointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.strength = 1;
    };

    const ro = new ResizeObserver(resize);
    ro.observe(root);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(root);
    resize();

    if (reduceMotion) {
      // Static, fully-annotated frame: every region shown as detected and tracked once.
      regions = freshRegions();
      regions.forEach((r) => {
        r.hits = 1;
        r.lastHit = -5000;
      });
      clock = 12000;
      drawFrame();
      raf = requestAnimationFrame(() => setStats({ sweeps: 1, raw: 3, distinct: 3, flagged: 1 }));
    } else {
      window.addEventListener("pointermove", onPointer, { passive: true });
      raf = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className="pointer-events-none relative h-[460px] w-full sm:h-[520px] lg:absolute lg:inset-0 lg:h-auto"
    >
      <canvas ref={canvasRef} className="absolute inset-0" aria-hidden="true" />

      {/* Left scrim so the headline stays readable over the field on wide screens. */}
      <div
        className="absolute inset-0 hidden lg:block"
        style={{
          background:
            "linear-gradient(90deg, #06110f 0%, rgba(6,17,15,0.94) 34%, rgba(6,17,15,0.35) 52%, rgba(6,17,15,0) 64%)",
        }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-x-0 bottom-0 h-24"
        style={{ background: "linear-gradient(180deg, rgba(6,17,15,0), #06110f)" }}
        aria-hidden="true"
      />

      <div
        className="absolute left-4 top-3 flex items-center gap-2 rounded-full border border-white/10 bg-black/30 px-3 py-1.5 text-xs font-medium text-[#cfe3de] backdrop-blur lg:left-[52%] lg:top-[4%]"
        aria-hidden="true"
      >
        <span className={styles.liveDot} />
        Illustrative simulation · not patient data
      </div>

      <div
        className={`${styles.glass} absolute inset-x-4 bottom-4 rounded-2xl px-4 py-3 lg:inset-x-auto lg:bottom-[6%] lg:right-[4%] lg:w-[480px] lg:px-5 lg:py-4`}
        aria-hidden="true"
      >
        <div className="grid grid-cols-4 gap-2 lg:gap-4">
          <HudStat label="Sweeps" value={stats.sweeps} />
          <HudStat label="Raw detections" value={stats.raw} />
          <HudStat label="Distinct regions" value={stats.distinct} emphasis />
          <HudStat label="Second-look" value={stats.flagged} amber />
        </div>
        <p className="mt-3 hidden border-t border-white/10 pt-2.5 text-xs leading-relaxed text-[#9fb5af] lg:block">
          Every sweep re-detects the same regions. Raw detections climb — distinct regions
          don&apos;t. That&apos;s tracking + dedup.
        </p>
      </div>

      <p className="sr-only">
        Illustrative animation: a scan line repeatedly sweeps an abstract tissue field and
        re-detects the same three regions. A counter shows raw detections increasing with each
        sweep while the number of distinct regions stays at three, demonstrating how EndoNav
        tracks and deduplicates regions across frames.
      </p>
    </div>
  );
}

function HudStat({
  label,
  value,
  emphasis,
  amber,
}: {
  label: string;
  value: number;
  emphasis?: boolean;
  amber?: boolean;
}) {
  const color = amber ? "text-[#f5c28a]" : emphasis ? "text-[#9be3d6]" : "text-[#e8f1ee]";
  return (
    <div>
      <div className={`font-mono text-xl font-semibold tabular-nums lg:text-2xl ${color}`}>
        {String(value).padStart(2, "0")}
      </div>
      <div className="mt-0.5 text-[11px] uppercase tracking-wider text-[#8aa39c]">{label}</div>
    </div>
  );
}
