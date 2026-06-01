"use client";

import { useEffect, useRef } from "react";

/**
 * Dreamy drifting-particle backdrop on a single <canvas> — soft glowing motes that
 * float upward with a gentle sine sway, tinted in the aurora/moon palette, with a subtle
 * depth-parallax that follows the pointer. Deliberately NOT a connected-node "particles.js"
 * network (that reads as fintech/tech); floating dust reads as dream.
 *
 * Performance + politeness, all handled here so it can't become a battery/jank problem:
 * - particle count scales with viewport area, hard-capped
 * - devicePixelRatio-aware (capped at 2) for crisp dots without over-drawing on retina
 * - pauses the rAF loop when the tab is hidden
 * - honors prefers-reduced-motion: renders ONE static frame, never animates
 * - cleans up rAF + listeners on unmount
 */
export function ParticleField({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvasEl = ref.current;
    if (!canvasEl) return;
    const context = canvasEl.getContext("2d");
    if (!context) return;
    // Re-bind to non-null typed consts so the narrowing survives into the inner closures
    // (TS widens control-flow narrowing back to `| null` across nested-function boundaries).
    const canvas: HTMLCanvasElement = canvasEl;
    const ctx: CanvasRenderingContext2D = context;

    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    // moon · aurora-soft · aurora · jade — rgb triples matching globals.css tokens
    const HUES = ["232,228,247", "179,167,240", "139,127,214", "111,207,151"];
    const rand = (a: number, b: number) => a + Math.random() * (b - a);

    interface Mote {
      x: number;
      y: number;
      vx: number;
      vy: number;
      sway: number;
      swaySpeed: number;
      phase: number;
      depth: number;
      glow: number; // render radius in logical px
      sprite: HTMLCanvasElement; // pre-rendered glow, drawn via drawImage each frame
    }

    let w = 0;
    let h = 0;
    let motes: Mote[] = [];
    let raf = 0;
    // eased pointer in normalized [0,1]; tx/ty are the targets we lerp toward
    const ptr = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };

    // Pre-render a mote's glow ONCE into a small offscreen canvas. A mote's look is fixed
    // (hue/opacity/radius); only its position changes — so we drawImage the sprite each
    // frame instead of allocating a fresh radial gradient + two rgba strings per mote per
    // frame (~5k gradient allocs/sec at 90 motes). Rasterized at dpr for retina crispness.
    function makeSprite(glow: number, o: number, hue: string, dpr: number): HTMLCanvasElement {
      const size = Math.max(2, Math.ceil(glow * 2 * dpr));
      const c = document.createElement("canvas");
      c.width = size;
      c.height = size;
      const sctx = c.getContext("2d");
      if (sctx) {
        const mid = size / 2;
        const rad = glow * dpr;
        const g = sctx.createRadialGradient(mid, mid, 0, mid, mid, rad);
        g.addColorStop(0, `rgba(${hue},${o})`);
        g.addColorStop(1, `rgba(${hue},0)`);
        sctx.fillStyle = g;
        sctx.beginPath();
        sctx.arc(mid, mid, rad, 0, Math.PI * 2);
        sctx.fill();
      }
      return c;
    }

    function build() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(90, Math.max(34, (w * h) / 16000)));
      motes = Array.from({ length: count }, () => {
        const depth = rand(0.2, 1); // far → near
        const r = rand(0.6, 2.4) * depth + 0.4;
        const o = rand(0.12, 0.66) * depth;
        const glow = r * 4;
        const hue = HUES[Math.floor(Math.random() * HUES.length)];
        return {
          x: rand(0, w),
          y: rand(0, h),
          vx: rand(-0.05, 0.05),
          vy: rand(-0.17, -0.04), // drift upward
          sway: rand(6, 22),
          swaySpeed: rand(0.004, 0.012),
          phase: rand(0, Math.PI * 2),
          depth,
          glow,
          sprite: makeSprite(glow, o, hue, dpr),
        };
      });
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      ptr.x += (ptr.tx - ptr.x) * 0.04;
      ptr.y += (ptr.ty - ptr.y) * 0.04;
      const px = ptr.x - 0.5;
      const py = ptr.y - 0.5;
      for (const m of motes) {
        if (!reduce) {
          m.x += m.vx;
          m.y += m.vy;
          m.phase += m.swaySpeed;
          if (m.y < -10) {
            m.y = h + 10;
            m.x = rand(0, w);
          }
          if (m.x < -10) m.x = w + 10;
          else if (m.x > w + 10) m.x = -10;
        }
        // parallax: nearer motes shift more, opposite the pointer, for depth
        const sx = m.x + Math.sin(m.phase) * m.sway - px * 46 * m.depth;
        const sy = m.y - py * 46 * m.depth;
        // cached sprite built at dpr; ctx has setTransform(dpr) active, so dest is logical px
        ctx.drawImage(m.sprite, sx - m.glow, sy - m.glow, m.glow * 2, m.glow * 2);
      }
    }

    const loop = () => {
      draw();
      raf = requestAnimationFrame(loop);
    };

    build();
    if (reduce) {
      draw();
    } else {
      raf = requestAnimationFrame(loop);
    }

    // Debounce to one rebuild per frame — `resize` fires rapidly during window-drag and
    // on every mobile URL-bar height change; an unthrottled build() reallocates every mote.
    // In reduced-motion mode the loop never runs, so we must repaint the static frame here
    // (build() reassigns canvas.width/height, which clears the bitmap per spec).
    let resizeRaf = 0;
    const onResize = () => {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        build();
        if (reduce) draw();
      });
    };
    const onMove = (e: PointerEvent) => {
      ptr.tx = e.clientX / window.innerWidth;
      ptr.ty = e.clientY / window.innerHeight;
    };
    const onVis = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else if (!reduce && raf === 0) {
        raf = requestAnimationFrame(loop);
      }
    };

    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("visibilitychange", onVis);

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(resizeRaf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
