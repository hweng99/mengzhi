/**
 * Curated NIM model allowlist. Verified live against integrate.api.nvidia.com on
 * 2026-05-29 — only OPEN-WEIGHTS + FREE models with no attribution burden are
 * included (excludes Llama-derived "Built with Llama" obligations and gpt-oss's
 * weaker zh-TW). IDs are volatile; re-verify before each deploy.
 *
 * `reasoning: true` → the model emits <think> traces by default and we must send
 * `chat_template_kwargs: { enable_thinking: false }` to suppress them (see provider.ts).
 *
 * 夢知 default = qwen3-next-80b-a3b-instruct: a NON-reasoning instruct model (3B active
 * MoE) — far faster for the one-shot structured JSON than a reasoning-class 120B, with
 * strong zh-TW, Apache-2.0, and no <think> risk. The reasoning 120B (Nemotron) took
 * 40–50s for the structured reading, which blows the route's 60s budget; the instruct
 * model returns in a fraction of that. All models here are free on NVIDIA NIM, so the
 * "NVIDIA NIM 免費模型" positioning holds regardless of which is default.
 */
export interface ModelOption {
  id: string;
  label: string;
  blurb: string;
  reasoning: boolean;
}

export const MODELS: readonly ModelOption[] = [
  {
    id: "qwen/qwen3-next-80b-a3b-instruct",
    label: "Qwen3-Next（預設）",
    blurb: "中文自然、回應快,適合即時解夢",
    reasoning: false,
  },
  {
    id: "deepseek-ai/deepseek-v4-flash",
    label: "DeepSeek V4 Flash",
    blurb: "中文流暢、速度快",
    reasoning: true,
  },
  {
    id: "qwen/qwen3.5-122b-a10b",
    label: "Qwen 3.5",
    blurb: "中文最自然、細膩",
    reasoning: true,
  },
  {
    id: "nvidia/nemotron-3-super-120b-a12b",
    label: "Nemotron 3 Super",
    blurb: "NVIDIA 開放模型,綜合表現穩定(較慢)",
    reasoning: true,
  },
  {
    id: "mistralai/mistral-small-4-119b-2603",
    label: "Mistral Small 4",
    blurb: "歐系模型,風格簡潔",
    reasoning: true,
  },
] as const;

// Derived from the allowlist (the first entry is labelled 預設) so the default
// can never silently drift out of the allowlist.
export const DEFAULT_MODEL = MODELS[0].id;

const MODEL_BY_ID = new Map(MODELS.map((m) => [m.id, m] as const));

export function isAllowedModel(id: unknown): id is string {
  return typeof id === "string" && MODEL_BY_ID.has(id);
}

export function isReasoningModel(id: string): boolean {
  return MODEL_BY_ID.get(id)?.reasoning ?? false;
}

/** Falls back to the default if the requested id is not on the allowlist. */
export function resolveModel(id: unknown): string {
  return isAllowedModel(id) ? id : DEFAULT_MODEL;
}
