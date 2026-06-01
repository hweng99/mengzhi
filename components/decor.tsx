import Image from "next/image";
import { cn } from "./ui";
import type { LensKey } from "@/lib/ai/dream-schema";

/**
 * Signature hero element: a luminous full moon. The source art (AI-generated) is
 * pre-knocked-out to an alpha-transparent PNG during build prep, so it composites
 * cleanly over any backdrop with NO mix-blend-mode — keeping it independent of
 * stacking context (the dream-sky photo lives in a separate fixed layer). Purely
 * decorative; the wrapper is a positioned box (required for next/image `fill`) and
 * takes size / position / opacity / z via className. Floats gently; honors
 * reduced-motion through the mz-float class.
 */
export function MoonOrb({ className }: { className?: string }) {
  return (
    <div className={cn("pointer-events-none select-none mz-float", className)} aria-hidden="true">
      <Image
        src="/moon.png"
        alt=""
        fill
        sizes="(max-width: 640px) 160px, 224px"
        className="object-contain"
      />
    </div>
  );
}

/** Section divider — a thin aurora hairline with a centered crescent. */
export function StarRule({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center justify-center gap-3", className)} aria-hidden="true">
      <span className="h-px w-16 bg-gradient-to-r from-transparent to-aurora/45" />
      <span className="text-aurora-soft/75">☾</span>
      <span className="h-px w-16 bg-gradient-to-l from-transparent to-aurora/45" />
    </div>
  );
}

/**
 * Per-framework glyph (stroke = currentColor, so the caller sets the hue):
 * 榮格 = a spiral (descent into the unconscious), 傳統 = a stacked trigram (卦),
 * 科學 = a brain-wave. Small, line-art, consistent weight.
 */
export function LensGlyph({ lens, className }: { lens: LensKey; className?: string }) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: cn("h-full w-full", className),
  };
  if (lens === "jung") {
    return (
      <svg {...common} aria-hidden="true">
        <path d="M12 12 m0 0 a1.5 1.5 0 1 1 1.5 -1.5 a4 4 0 1 1 -4 4 a6.5 6.5 0 1 1 6.5 -6.5" />
      </svg>
    );
  }
  if (lens === "traditional") {
    return (
      <svg {...common} aria-hidden="true">
        <line x1="5" y1="7" x2="19" y2="7" />
        <line x1="5" y1="12" x2="10" y2="12" />
        <line x1="14" y1="12" x2="19" y2="12" />
        <line x1="5" y1="17" x2="19" y2="17" />
      </svg>
    );
  }
  return (
    <svg {...common} aria-hidden="true">
      <path d="M2 12 H6 L8 6 L12 18 L15 9 L17 12 H22" />
    </svg>
  );
}
