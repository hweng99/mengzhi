import { forwardRef } from "react";
import type { DreamReading } from "@/lib/ai/dream-schema";
import { LENS_LABEL, sortLenses } from "@/lib/ai/dream-schema";
import { CONSENSUS_META, LENS_HUE } from "@/lib/card";
import { SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";
import { LensGlyph } from "./decor";

/**
 * The shareable result card — a fixed-width portrait keepsake captured to PNG by
 * exportCardPng. Self-contained (inline-friendly styling, CJK system fonts) so the
 * html-to-image clone rasterizes identically. Watermarked so every shared card is a
 * findable ad. Lens leanings are one-liners by schema contract, so the layout stays tight.
 */
export const DreamCard = forwardRef<HTMLDivElement, { reading: DreamReading }>(function DreamCard(
  { reading },
  ref,
) {
  const meta = CONSENSUS_META[reading.consensus.level];
  // lenses come back jung→traditional→science by contract; sort defensively anyway.
  const lenses = sortLenses(reading.lenses);

  return (
    <div
      ref={ref}
      className="relative w-[384px] overflow-hidden rounded-[26px] border border-line/70 px-7 pb-6 pt-8 text-moon"
      style={{
        background:
          "radial-gradient(120% 80% at 82% 6%, rgba(179,167,240,0.22), transparent 55%)," +
          "radial-gradient(90% 70% at 10% 104%, rgba(111,207,151,0.1), transparent 60%)," +
          "linear-gradient(180deg, #15132e 0%, #0b0a1f 60%, #07060f 100%)",
      }}
    >
      {/* moon mark, top-right */}
      <div
        className="absolute right-6 top-6 h-14 w-14 rounded-full"
        style={{
          background: "radial-gradient(circle at 38% 34%, #fdfcff, #dcd6f4 52%, #9a8fda)",
          boxShadow: "0 0 28px 4px rgba(179,167,240,0.35)",
        }}
      />

      {/* wordmark */}
      <div className="relative flex items-baseline gap-2">
        <span className="font-display text-2xl font-bold tracking-wider text-aurora-soft">{SITE_NAME}</span>
        <span className="text-[11px] tracking-[0.3em] text-muted/80">AI 解夢</span>
      </div>

      {/* keywords */}
      <div className="relative mt-5 flex flex-wrap gap-1.5">
        {reading.keywords.slice(0, 5).map((k) => (
          <span
            key={k}
            className="rounded-full border border-line/80 bg-night-deep/40 px-2.5 py-1 text-xs text-moon/90"
          >
            {k}
          </span>
        ))}
      </div>

      {/* consensus badge */}
      <div className="relative mt-5 flex items-center gap-2">
        <span className={`text-sm tracking-wider ${meta.hue}`}>✦ {meta.label}</span>
        <span className="text-sm tracking-[0.15em] text-aurora-soft/80" aria-hidden="true">
          {"●".repeat(meta.stars)}
          <span className="text-line">{"○".repeat(3 - meta.stars)}</span>
        </span>
      </div>

      {/* three frameworks — one-line leanings */}
      <div className="relative mt-4 space-y-2.5">
        {lenses.map((l) => (
          <div key={l.framework} className="flex items-start gap-2.5">
            <span className={`mt-0.5 h-4 w-4 shrink-0 ${LENS_HUE[l.framework].text}`}>
              <LensGlyph lens={l.framework} />
            </span>
            <div className="min-w-0">
              <span className="text-[11px] tracking-wide text-muted">{LENS_LABEL[l.framework]}</span>
              <p className="text-[13px] leading-5 text-moon/90">{l.leaning}</p>
            </div>
          </div>
        ))}
      </div>

      {/* summary — the takeaway */}
      <div className="relative mt-5 rounded-2xl border border-line/60 bg-night-deep/30 px-4 py-3.5">
        <p className="font-display text-[15px] leading-7 text-moon">{reading.summary}</p>
      </div>

      {/* watermark */}
      <div className="relative mt-5 flex items-center justify-between border-t border-line/50 pt-3">
        <span className="text-[11px] tracking-wide text-muted/80">
          {SITE_NAME} · {SITE_TAGLINE}
          {SITE_URL ? ` · ${SITE_URL}` : ""}
        </span>
        <span className="text-[10px] text-muted/50">夢境僅供自我覺察參考</span>
      </div>
    </div>
  );
});
