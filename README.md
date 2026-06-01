# Mengzhi · AI Dream Interpretation

> **English summary** | [繁體中文說明見下方](#夢知-mengzhi--ai-解夢工具)

An open-source, free AI dream interpretation tool. Describe last night's dream — it first asks about your recent context, then interprets through three independent frameworks: **Jungian symbolism**, **Traditional interpretation**, and **Sleep & emotion science**. Only highlights consensus where all three agree; honestly marks divergences.

- **Free & no account required**
- **Stateless** — no database, no user data stored server-side
- **Three-framework cross-analysis** with consensus confidence marking
- Generates a downloadable **dream card image**
- Powered by NVIDIA NIM open-source models
- **Live demo**: https://mengzhi.vercel.app
- **Sister project**: [Zhiming (知命) — Three-System Astrology AI](https://github.com/hweng99/zhiming)

Built with Next.js · TypeScript · NVIDIA NIM · Vercel AI SDK

---

# 夢知 (Mengzhi) — AI 解夢工具

免費、不用註冊的 AI 解夢小工具。把昨晚的夢說給它聽,它**先問你最近的狀況**,再用**榮格象徵 / 傳統解夢 / 睡眠情緒科學**三套框架各自獨立解讀,**只把三邊都同意的地方標成高信賴**,分歧處誠實標示。結果產出一張可下載分享的圖卡。

> 個人非商業研究專案,刻意不掛 LUCE。跑 NVIDIA NIM 免費開源模型。解讀由 AI 詮釋,**夢境僅供自我覺察參考,非醫療或心理診斷**。
> 「免費工具發射引擎」接續知命的下一發(姊妹站:`../zhiming`)。

## 架構

```
單頁 (app/page.tsx, client)
  夢境 textarea + 2–3 題近況 context (recent / mood / recurring)
        │ POST /api/interpret  { dream, context }
        ▼
app/api/interpret/route.ts  (nodejs, maxDuration 60)
  byte-cap → sanitize → per-IP rate-limit → interpretDream()
        ▼
lib/ai/interpret.ts
  generateText(NIM) + 自行 extractJson + zod 驗證 + 一次嚴格 retry
  (共用 AbortSignal deadline,整體 wall-clock 釘在 60s 內)
        │ DreamReading { keywords, lenses[3], consensus, summary, reminder }
        ▼
結果區 (三框架各自解讀 + 共識高信賴標記 + 分歧誠實標示) + DreamCard → PNG 下載
```

## 關鍵設計決策

- **不用 `generateObject`,改 `generateText` + 自行 parse JSON**:NIM 開源模型(Nemotron 等)不可靠支援 OpenAI strict structured output(`response_format json_schema`)—— provider 會警告 `only supported with structuredOutputs` 並重試到爆 60s 預算。用 prompt 驅動結構 + brace-depth 掃描抽 JSON + zod 驗證,跨所有 NIM 模型可攜。詳見 `lib/ai/interpret.ts` 註解。
- **預設模型 = `qwen/qwen3-next-80b-a3b-instruct`**(非 reasoning,~20s)。reasoning 級 120B(Nemotron)單次結構化要 ~50s,會爆 Vercel 60s。所有 NIM 模型皆免費,「NVIDIA NIM 免費模型」定位不受影響。
- **無 ground-truth**:解夢是 AI 詮釋(有別於知命的確定性排盤)。可信度來自三框架交叉共識 + 先問近況個人化。
- **stateless,無 DB、無 auth**。前端 localStorage 軟性「一天一次」(誠實標示、不做後端強制)。
- **三框架知識庫**在 `lib/kb/{voice,jung,traditional,science,synthesis}.ts`,system-prompt 注入。安全紅線(禁恐嚇/禁診斷/禁宿命/去凶兆)在 voice + 每份 KB 內。

## 本地開發

```bash
# 需要 NVIDIA NIM API key(nvapi-…)在 .env.local:
#   NVIDIA_NIM_API_KEY=nvapi-xxxx
npm install
npm run dev            # http://localhost:3000
npm run lint
npm run build

# 實機 smoke(需 server 在跑):
npx next start -p 3939 &
SMOKE_BASE=http://localhost:3939 node scripts/smoke.mjs
```

## 部署(Vercel)— 上線前 checklist

1. 設定環境變數 `NVIDIA_NIM_API_KEY`。
2. **deploy 前** re-verify 所選 NIM model id 仍 live(IDs 會變動)+ license(Qwen3-Next = Apache 2.0;Nemotron = NVIDIA Nemotron Open Model License,皆免商用授權、無 Llama attribution)。
3. 回填 `lib/site.ts` 的 `SITE_URL`(會印在分享圖卡浮水印 → 每張卡=一則可被搜尋到的免費廣告)。
4. Vercel Deployments 確認 **只有 1 個 Active SUCCESS、0 FAILED**(trigger-wins lifecycle,FAILED 殘留會變未爆彈)。
5. 上線後對齊發射文(`corp-agent/700_content/drafts/threads-personal-posts.md` #001):確認三框架交叉、先問近況、結果圖卡都真的有做,回填 URL,過 style gate 再發。

## 檔案地圖

| 路徑 | 角色 |
|---|---|
| `app/page.tsx` | 單頁狀態機(輸入→loading→結果→圖卡) |
| `app/api/interpret/route.ts` | 唯一 API route |
| `lib/ai/interpret.ts` | NIM 呼叫 + JSON 抽取 + 驗證(承重) |
| `lib/ai/dream-schema.ts` | zod schema + LensKey/LENS_LABEL/sortLenses |
| `lib/ai/dream-prompt.ts` | system / user prompt builder |
| `lib/ai/{provider,models,rate-limit}.ts` | 沿用自 zhiming(NIM provider / allowlist / per-IP guard) |
| `lib/kb/*.ts` | 三框架知識庫(voice/jung/traditional/science/synthesis) |
| `lib/card.ts` | 圖卡 PNG 匯出 + CONSENSUS_META / LENS_HUE(顯示 metadata 單一來源) |
| `components/{DreamCard,decor,ui}.tsx` | 結果圖卡 / 月相極光裝飾 / UI primitives |
