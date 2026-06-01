"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button, Card, TextArea, TextInput, cn, revealDelay as d } from "@/components/ui";
import { MoonOrb, StarRule, LensGlyph } from "@/components/decor";
import { DreamCard } from "@/components/DreamCard";
import { exportCardPng, CONSENSUS_META, LENS_HUE } from "@/lib/card";
import { hasInterpretedToday, markInterpretedToday, subscribeUsage } from "@/lib/usage";
import { LENS_LABEL, sortLenses, type DreamReading, type LensKey } from "@/lib/ai/dream-schema";

const FRAMEWORKS: { lens: LensKey; desc: string }[] = [
  { lens: "jung", desc: "夢是潛意識寄來的信,看它在補你白天忽略的哪一塊。" },
  { lens: "traditional", desc: "周公與民俗的文化視角,去掉吉凶占斷,留下覺察。" },
  { lens: "science", desc: "大腦在整理白天的情緒與壓力,連續性與威脅演練。" },
];

const MOOD_OPTIONS = ["最近還算放鬆", "平平淡淡", "有點累", "壓力有點大", "情緒低落", "說不太上來"];
const RECURRING_OPTIONS = ["第一次做這個夢", "偶爾會夢到", "最近常常重複"];

const LOADING_LINES = [
  "正在傾聽你的夢…",
  "讓三個視角各自端詳…",
  "尋找三邊交會的地方…",
  "把象徵接回你的生活…",
];

type Status = "idle" | "loading" | "done" | "error";

/** Selectable chip group — low-friction context capture (higher completion than free text). */
function Chips({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => onChange(value === o ? "" : o)}
          className={cn(
            "rounded-full border px-3 py-1.5 text-xs transition-all",
            value === o
              ? "border-aurora/70 bg-aurora/15 text-aurora-soft"
              : "border-line/70 text-muted hover:border-aurora/40 hover:text-moon",
          )}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

export default function Home() {
  const [dream, setDream] = useState("");
  const [recent, setRecent] = useState("");
  const [mood, setMood] = useState("");
  const [recurring, setRecurring] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [reading, setReading] = useState<DreamReading | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [loadingLine, setLoadingLine] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [exportFailed, setExportFailed] = useState(false);

  // Client-only external state (localStorage) read the React 19 way — server snapshot is
  // false, so no hydration mismatch; markInterpretedToday() notifies and re-renders this.
  const seenToday = useSyncExternalStore(subscribeUsage, hasInterpretedToday, () => false);

  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (status !== "loading") return;
    const t = setInterval(() => setLoadingLine((i) => (i + 1) % LOADING_LINES.length), 2200);
    return () => clearInterval(t);
  }, [status]);

  const canSubmit = dream.trim().length >= 4 && status !== "loading";

  const submit = useCallback(async () => {
    if (dream.trim().length < 4) return;
    setStatus("loading");
    setErrorMsg("");
    setLoadingLine(0);
    try {
      const res = await fetch("/api/interpret", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dream, context: { recent, mood, recurring } }),
      });
      const data = (await res.json().catch(() => ({}))) as { reading?: DreamReading; error?: string };
      if (!res.ok || !data.reading) {
        // Keep a specific message even when the error body wasn't JSON-parseable.
        const fallback =
          res.status === 429
            ? "解夢的人有點多,稍等一下再回來試試。"
            : res.status === 413
              ? "夢境內容太長了,精簡一點再試試。"
              : "解夢師暫時無法回應,請稍後再試。";
        setErrorMsg(data.error || fallback);
        setStatus("error");
        return;
      }
      setReading(data.reading);
      markInterpretedToday();
      setStatus("done");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setErrorMsg("網路好像斷了,確認連線後再試一次。");
      setStatus("error");
    }
  }, [dream, recent, mood, recurring]);

  const download = useCallback(async () => {
    if (!cardRef.current) return;
    setDownloading(true);
    setExportFailed(false);
    try {
      await exportCardPng(cardRef.current);
    } catch (err) {
      // Don't fail silently — the share card is the growth loop. Surface a screenshot
      // fallback to the user and leave an operator breadcrumb.
      setExportFailed(true);
      console.error("[mengzhi] card export failed:", err);
    } finally {
      setDownloading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setReading(null);
    setStatus("idle");
    setDream("");
    setRecent("");
    setMood("");
    setRecurring("");
  }, []);

  // ── RESULT VIEW ──────────────────────────────────────────────
  if (status === "done" && reading) {
    const meta = CONSENSUS_META[reading.consensus.level];
    const lenses = sortLenses(reading.lenses);
    return (
      <main className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col px-6 py-14">
        <div className="mz-reveal flex items-center justify-between" style={d(0)}>
          <span className="font-display text-xl font-bold tracking-wider text-aurora-soft">夢知</span>
          <button onClick={reset} className="text-xs text-muted transition-colors hover:text-moon">
            ← 再解一個夢
          </button>
        </div>

        {/* keywords */}
        <div className="mz-reveal mt-8 flex flex-wrap gap-2" style={d(60)}>
          {reading.keywords.map((k) => (
            <span
              key={k}
              className="rounded-full border border-line/80 bg-panel/50 px-3 py-1 text-sm text-moon/90"
            >
              {k}
            </span>
          ))}
        </div>

        {/* consensus banner */}
        <div className="mz-reveal mt-5" style={d(120)}>
          <Card className="border-line/60">
            <div className="flex items-center gap-2.5">
              <span className={cn("text-sm font-medium tracking-wider", meta.hue)}>
                ✦ {meta.label}
              </span>
              <span className="tracking-[0.15em] text-aurora-soft/80" aria-hidden="true">
                {"●".repeat(meta.stars)}
                <span className="text-line">{"○".repeat(3 - meta.stars)}</span>
              </span>
            </div>
            <p className="mt-2 text-sm leading-7 text-moon/90">{reading.consensus.statement}</p>
          </Card>
        </div>

        {/* three lenses */}
        <div className="mt-5 space-y-3">
          {lenses.map((l, i) => (
            <div key={l.framework} className="mz-reveal" style={d(180 + i * 90)}>
              <Card className={cn("border", LENS_HUE[l.framework].border)}>
                <div className="flex items-center gap-2.5">
                  <span className={cn("h-5 w-5", LENS_HUE[l.framework].text)}>
                    <LensGlyph lens={l.framework} />
                  </span>
                  <h3 className="font-display text-base text-moon">{LENS_LABEL[l.framework]}</h3>
                </div>
                <p className={cn("mt-2 text-sm font-medium", LENS_HUE[l.framework].text)}>{l.leaning}</p>
                <p className="mt-1.5 text-sm leading-7 text-muted">{l.reading}</p>
              </Card>
            </div>
          ))}
        </div>

        {/* agreements + divergences */}
        {(reading.consensus.agreements.length > 0 || reading.consensus.divergences.length > 0) && (
          <div className="mz-reveal mt-5 grid gap-3 sm:grid-cols-2" style={d(470)}>
            {reading.consensus.agreements.length > 0 && (
              <Card className="border-jade/30">
                <h4 className="text-xs font-medium tracking-wider text-jade">三邊交會 · 比較有把握</h4>
                <ul className="mt-2 space-y-1.5">
                  {reading.consensus.agreements.map((a, i) => (
                    <li key={i} className="flex gap-2 text-sm leading-6 text-moon/90">
                      <span className="text-jade">✓</span>
                      <span>{a}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
            {reading.consensus.divergences.length > 0 && (
              <Card className="border-rose/30">
                <h4 className="text-xs font-medium tracking-wider text-rose">視角不一 · 同一個夢的不同切面</h4>
                <ul className="mt-2 space-y-1.5">
                  {reading.consensus.divergences.map((v, i) => (
                    <li key={i} className="flex gap-2 text-sm leading-6 text-moon/90">
                      <span className="text-rose">⚖</span>
                      <span>{v}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </div>
        )}

        {/* summary */}
        <div className="mz-reveal mt-6 text-center" style={d(560)}>
          <p className="mx-auto max-w-lg font-display text-lg leading-9 text-moon">{reading.summary}</p>
          <p className="mt-3 text-xs leading-6 text-muted/80">{reading.reminder}</p>
        </div>

        <StarRule className="mz-reveal my-8" />

        {/* shareable card + download */}
        <div className="mz-reveal flex flex-col items-center" style={d(640)}>
          <p className="mb-4 text-sm text-muted">把這張卡帶走,分享你的夢 ↓</p>
          <DreamCard ref={cardRef} reading={reading} />
          <div className="mt-5 flex gap-3">
            <Button onClick={download} disabled={downloading}>
              {downloading ? "產生圖卡中…" : "下載結果圖卡"}
            </Button>
            <Button variant="outline" onClick={reset}>
              再做一個夢
            </Button>
          </div>
          {exportFailed && (
            <p className="mt-3 text-xs text-rose">圖卡產生失敗,可直接截圖這張卡片保存與分享 🌙</p>
          )}
        </div>

        <p className="mt-10 text-center text-xs leading-6 text-muted/60">
          解讀由 AI 詮釋,夢境僅供自我覺察參考,並非醫療或心理診斷。若反覆的夢讓你困擾,找專業聊聊會更有幫助。
        </p>
      </main>
    );
  }

  // ── INPUT / LOADING / ERROR VIEW ─────────────────────────────
  return (
    <main className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col items-center px-6 py-16 sm:py-20">
      <MoonOrb className="absolute right-[6%] top-[3%] h-40 w-40 opacity-90 sm:h-56 sm:w-56" />

      {/* hero */}
      <div className="relative z-10 flex flex-col items-center text-center">
        <p
          className="mz-reveal mb-4 text-xs tracking-[0.5em] text-aurora-soft/90 [text-shadow:0_1px_8px_rgba(7,6,15,0.9)]"
          style={d(0)}
        >
          三 框 架 交 叉 解 夢
        </p>
        <div className="mz-reveal relative" style={d(80)}>
          <div
            className="mz-glow-pulse pointer-events-none absolute left-1/2 top-1/2 -z-10 h-52 w-52 rounded-full sm:h-64 sm:w-64"
            style={{
              background:
                "radial-gradient(circle, rgba(7,6,15,0.62), rgba(7,6,15,0.28) 45%, transparent 72%)",
            }}
            aria-hidden="true"
          />
          <h1 className="mz-shimmer mz-wordmark font-display text-7xl font-bold sm:text-8xl">
            夢知
          </h1>
        </div>
        <p className="mz-reveal mt-6 max-w-md text-base leading-8 text-muted" style={d(200)}>
          把昨晚的夢說給夢知聽。它<span className="text-moon">先問你最近的狀況</span>,再用
          <span className="text-aurora-soft">榮格象徵</span>、<span className="text-rose">傳統解夢</span>、
          <span className="text-jade">睡眠情緒科學</span>三套框架各自解讀,
          <span className="text-moon">只把三邊都同意的地方標成高信賴</span>。
        </p>
      </div>

      {/* form */}
      <div className="mz-reveal relative z-10 mt-10 w-full" style={d(320)}>
        <Card className="space-y-5 p-6">
          <div className="space-y-1.5">
            <span className="text-sm text-muted">昨晚的夢</span>
            <TextArea
              rows={4}
              maxLength={4000}
              value={dream}
              onChange={(e) => setDream(e.target.value)}
              placeholder="盡量描述你記得的畫面、人、地點和感覺…記得越多,解得越準。"
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-sm text-muted">最近生活裡,有什麼事特別佔據你的心?</span>
            <TextInput
              value={recent}
              onChange={(e) => setRecent(e.target.value)}
              placeholder="例如:換工作的決定、一段關係、某個煩惱…(可留白)"
            />
          </div>

          <div className="space-y-2">
            <span className="text-sm text-muted">最近整體的心情?</span>
            <Chips options={MOOD_OPTIONS} value={mood} onChange={setMood} />
          </div>

          <div className="space-y-2">
            <span className="text-sm text-muted">這個夢是…</span>
            <Chips options={RECURRING_OPTIONS} value={recurring} onChange={setRecurring} />
          </div>

          {status === "error" && (
            <p className="rounded-xl border border-rose/40 bg-rose/[0.08] px-3.5 py-2.5 text-sm text-rose">
              {errorMsg}
            </p>
          )}

          <div className="flex flex-col items-center gap-2 pt-1">
            <Button onClick={submit} disabled={!canSubmit} className="w-full sm:w-auto sm:px-10">
              {status === "loading" ? LOADING_LINES[loadingLine] : "開始解夢"}
            </Button>
            {seenToday && status !== "loading" && (
              <p className="text-xs text-muted/70">你今天已經解過一個夢了 · 想再解一個也可以 🌙</p>
            )}
          </div>
        </Card>
      </div>

      {/* three-framework explainer */}
      <div className="mz-reveal my-12 w-full" style={d(420)}>
        <StarRule />
      </div>
      <div className="relative z-10 grid w-full gap-4 sm:grid-cols-3">
        {FRAMEWORKS.map((f, i) => (
          <div
            key={f.lens}
            className="mz-reveal group rounded-2xl border border-line/70 bg-panel/45 p-5 text-left backdrop-blur-sm transition-colors hover:border-aurora/40"
            style={d(480 + i * 110)}
          >
            <div className={cn("mb-3 h-7 w-7", LENS_HUE[f.lens].text)}>
              <LensGlyph lens={f.lens} />
            </div>
            <h2 className="font-display text-base text-moon">{LENS_LABEL[f.lens]}</h2>
            <p className="mt-1.5 text-xs leading-6 text-muted">{f.desc}</p>
          </div>
        ))}
      </div>

      <div className="mz-reveal relative z-10 mt-12 max-w-md space-y-2 text-center text-xs leading-6 text-muted/75" style={d(820)}>
        <p>夢知不查字典——它把每個象徵接回你最近的生活,所以才會先問你的近況。</p>
        <p>免費、不用註冊。夢境內容只用來這一次解讀,不會儲存。</p>
        <p>解讀由 AI 詮釋,僅供自我覺察參考,並非醫療或心理診斷。</p>
      </div>
    </main>
  );
}
