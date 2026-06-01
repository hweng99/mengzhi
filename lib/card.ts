import type { ConsensusLevel, LensKey } from "./ai/dream-schema";

/**
 * Consensus level → at-a-glance display meta (stars + label + accent hue). `stars`
 * mirrors the synthesis KB's grading (3 = all three frameworks agree … 0 = they diverge)
 * so the badge on the shareable card and the on-page result can never drift apart. The
 * on-page result and the card both read `hue` from here — one source for level colour.
 */
export const CONSENSUS_META: Record<ConsensusLevel, { stars: number; label: string; hue: string }> = {
  high: { stars: 3, label: "三框架共識", hue: "text-jade" },
  partial: { stars: 2, label: "兩框架同意", hue: "text-aurora-soft" },
  single: { stars: 1, label: "單一視角", hue: "text-muted" },
  divergent: { stars: 0, label: "視角分歧", hue: "text-rose" },
};

/**
 * Per-lens accent palette (Tailwind text + border classes) — the single source for both
 * the on-page lens cards (uses .text + .border) and the share card (uses .text).
 */
export const LENS_HUE: Record<LensKey, { text: string; border: string }> = {
  jung: { text: "text-aurora-soft", border: "border-aurora/40" },
  traditional: { text: "text-rose", border: "border-rose/35" },
  science: { text: "text-jade", border: "border-jade/35" },
};

/**
 * Render a DOM node to PNG and trigger a download. html-to-image is lazy-loaded so it
 * never ships in the initial bundle. Mirrors the proven zhiming card-export flow:
 * wait for fonts (CJK <foreignObject> clones rasterize blank otherwise) and warm up
 * Safari's first capture (which can come back blank) by rendering twice.
 */
export async function exportCardPng(node: HTMLElement): Promise<void> {
  const { toPng } = await import("html-to-image");
  if (typeof document !== "undefined" && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      /* ignore — best-effort */
    }
  }
  const opts = { pixelRatio: 2, backgroundColor: "#0b0a1f", cacheBust: true };
  await toPng(node, opts); // Safari warm-up — discard the first (sometimes blank) capture.
  const dataUrl = await toPng(node, opts);
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = `夢知-解夢卡-${new Date().toISOString().slice(0, 10)}.png`;
  a.click();
}
