// Live smoke test for /api/interpret — verifies the real NIM round-trip:
// structured output validates, all 3 lenses present, consensus shape correct, NO <think> leak.
// Requires a running server (next start / next dev) with NVIDIA_NIM_API_KEY set.
//   node scripts/smoke.mjs            (defaults to http://localhost:3939)
//   SMOKE_BASE=http://localhost:3000 node scripts/smoke.mjs

const BASE = process.env.SMOKE_BASE || "http://localhost:3939";

const sample = {
  dream:
    "我夢到自己在一棟很舊的老房子裡走來走去,一直找不到出口。後來牙齒突然一顆一顆掉下來,我蹲在地上很慌張,想喊卻喊不出聲音。",
  context: {
    recent: "最近在考慮要不要換工作,一直拿不定主意",
    mood: "壓力有點大",
    recurring: "偶爾會夢到",
  },
};

const ctrl = new AbortController();
const timer = setTimeout(() => ctrl.abort(), 70_000);

console.log(`=== 夢知 /api/interpret smoke test → ${BASE} ===`);
let data;
try {
  const res = await fetch(`${BASE}/api/interpret`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(sample),
    signal: ctrl.signal,
  });
  console.log("HTTP status:", res.status);
  data = await res.json();
} catch (e) {
  console.error("REQUEST FAILED:", e.message);
  process.exit(1);
} finally {
  clearTimeout(timer);
}

if (!data?.reading) {
  console.error("NO reading in response:", JSON.stringify(data).slice(0, 400));
  process.exit(1);
}

const r = data.reading;
const blob = JSON.stringify(r);
const FRAMEWORKS = ["jung", "traditional", "science"];
const LEVELS = ["high", "partial", "single", "divergent"];

const checks = {
  "keywords 非空": Array.isArray(r.keywords) && r.keywords.length > 0,
  "lenses 恰為 3": Array.isArray(r.lenses) && r.lenses.length === 3,
  "三框架齊全(jung/traditional/science)": FRAMEWORKS.every((f) => r.lenses?.some((l) => l.framework === f)),
  "每個 lens 有 reading + leaning": r.lenses?.every((l) => l.reading?.length > 0 && l.leaning?.length > 0),
  "consensus.level 合法": LEVELS.includes(r.consensus?.level),
  "consensus.agreements/divergences 是陣列": Array.isArray(r.consensus?.agreements) && Array.isArray(r.consensus?.divergences),
  "consensus.statement 非空": typeof r.consensus?.statement === "string" && r.consensus.statement.length > 0,
  "summary 非空": typeof r.summary === "string" && r.summary.length > 0,
  "reminder 非空": typeof r.reminder === "string" && r.reminder.length > 0,
  "無 <think> 洩漏": !blob.includes("<think>") && !blob.includes("</think>"),
};

let ok = true;
for (const [k, v] of Object.entries(checks)) {
  console.log(`${v ? "✓" : "✗"} ${k}`);
  if (!v) ok = false;
}

console.log("\n--- 取樣輸出 ---");
console.log("keywords:", r.keywords?.join("、"));
console.log("consensus:", r.consensus?.level, "→", r.consensus?.statement);
r.lenses?.forEach((l) => console.log(`[${l.framework}] ${l.leaning}`));
console.log("summary:", r.summary);
console.log("reminder:", r.reminder);

console.log(ok ? "\n=== SMOKE PASS ===" : "\n=== SMOKE FAIL ===");
process.exit(ok ? 0 : 1);
