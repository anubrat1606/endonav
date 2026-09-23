import type { DetectedRegion } from "@/lib/types";
import { ANATOMICAL_REGION_LABELS } from "@/lib/types";

interface OverlayImageProps {
  src: string;
  alt: string;
  regions: DetectedRegion[];
}

/**
 * Draws bounding boxes over the image using normalized [0,1] coordinates from
 * backend/app/schemas.py's BoundingBox. The boxes are decorative (aria-hidden) — the same
 * information is also exposed as a visually-hidden list below for screen reader users, per
 * WCAG "don't convey info by visuals alone".
 */
export function OverlayImage({ src, alt, regions }: OverlayImageProps) {
  return (
    <div>
      <div className="relative w-full overflow-hidden rounded-lg border border-[var(--color-border)] bg-black/5">
        {/* eslint-disable-next-line @next/next/no-img-element -- user-uploaded blob URL, not a static asset */}
        <img src={src} alt={alt} className="block w-full" />
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {regions.map((region) => {
            const left = region.bbox.x_min * 100;
            const top = region.bbox.y_min * 100;
            const width = (region.bbox.x_max - region.bbox.x_min) * 100;
            const height = (region.bbox.y_max - region.bbox.y_min) * 100;
            return (
              <div
                key={region.id}
                className={`absolute rounded-sm border-2 ${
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
      </div>

      <ul className="sr-only">
        {regions.map((region) => (
          <li key={region.id}>
            Candidate suspicious region near {ANATOMICAL_REGION_LABELS[region.anatomical_region]},
            confidence {Math.round(region.confidence * 100)} percent
            {region.second_look_flag ? ", flagged for second-look review" : ""}.
          </li>
        ))}
      </ul>
    </div>
  );
}
