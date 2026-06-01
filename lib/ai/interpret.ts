import { generateText } from "ai";
import { ZodError } from "zod";
import { getNim, NIM_SAMPLING } from "./provider";
import { buildDreamSystemPrompt, buildDreamUserPrompt } from "./dream-prompt";
import { DreamReadingSchema, type DreamInput, type DreamReading } from "./dream-schema";
import { logError } from "@/lib/log";

/**
 * Thrown when the model reply can't be parsed into our JSON object — the ONE failure class
 * a stricter-reminder retry can actually fix. Typed (not a message-substring match) so the
 * retry gate below can't silently break if these messages are ever reworded.
 */
export class MalformedOutputError extends Error {}

// 3 lens readings (~200字 each) + consensus + summary fits well under this; the bound
// keeps a runaway generation inside the 60s function budget (maxDuration in the route).
const MAX_OUTPUT_TOKENS = 1600;
// Hard wall-clock bound shared across BOTH attempts so total time can't exceed the
// route's 60s maxDuration (the AI SDK's own maxRetries + backoff are otherwise unbounded
// against wall-clock). 50s leaves headroom for route overhead + response serialization.
const DEADLINE_MS = 50_000;

const JSON_SHAPE_HINT = `{"keywords":["..."],"lenses":[{"framework":"jung","reading":"...","leaning":"..."},{"framework":"traditional","reading":"...","leaning":"..."},{"framework":"science","reading":"...","leaning":"..."}],"consensus":{"level":"high|partial|single|divergent","agreements":["..."],"divergences":["..."],"statement":"..."},"summary":"...","reminder":"..."}`;

/**
 * Isolate the first balanced JSON object from a model reply, tolerant of ```json fences
 * AND of trailing prose that itself contains braces (e.g. a sign-off like "(若 {心情} 持續…)").
 * A naive lastIndexOf("}") would grab the brace in that trailing prose and capture garbage.
 * We scan from the first "{" tracking brace depth while respecting string/escape state,
 * and stop at the matching close of that first object.
 */
export function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fenced ? fenced[1] : text;
  const start = body.indexOf("{");
  if (start === -1) throw new MalformedOutputError("no JSON object found in model output");

  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < body.length; i++) {
    const c = body[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
    } else if (c === '"') {
      inStr = true;
    } else if (c === "{") {
      depth++;
    } else if (c === "}" && --depth === 0) {
      try {
        return JSON.parse(body.slice(start, i + 1));
      } catch {
        throw new MalformedOutputError("model emitted invalid JSON");
      }
    }
  }
  throw new MalformedOutputError("no balanced JSON object found in model output");
}

/**
 * One-shot structured dream interpretation.
 *
 * We DON'T use generateObject: open-weights NIM models don't reliably support OpenAI
 * strict structured output (response_format json_schema) — the provider warns
 * "only supported with structuredOutputs" and the SDK then retries until it blows the
 * 60s budget. Instead we drive structure through the prompt and parse the JSON ourselves
 * (zod-validated). Portable across every model on the allowlist, with one stricter retry
 * for the occasional prose-wrapped or near-miss reply.
 *
 * Both attempts share ONE deadline (DEADLINE_MS) so total wall-clock stays inside the
 * route's maxDuration regardless of SDK-level retries/backoff; maxRetries is capped to 1.
 * getNim()'s transformRequestBody injects enable_thinking:false, so no <think> leaks.
 */
export async function interpretDream(modelId: string, input: DreamInput): Promise<DreamReading> {
  const userPrompt = buildDreamUserPrompt(input);
  const model = getNim().chatModel(modelId);
  const signal = AbortSignal.timeout(DEADLINE_MS);
  const system = `${buildDreamSystemPrompt()}

## 輸出格式(務必嚴格遵守)
只輸出符合下列結構的「純 JSON 物件」:不要任何前後說明文字、不要 markdown 圍欄、不要 <think>。所有欄位必填,lenses 必為 jung / traditional / science 三項。
${JSON_SHAPE_HINT}`;

  const once = async (extra: string): Promise<DreamReading> => {
    const { text } = await generateText({
      model,
      system,
      prompt: userPrompt + extra,
      temperature: NIM_SAMPLING.temperature,
      topP: NIM_SAMPLING.topP,
      maxOutputTokens: MAX_OUTPUT_TOKENS,
      maxRetries: 1,
      abortSignal: signal,
    });
    return DreamReadingSchema.parse(extractJson(text));
  };

  try {
    return await once("");
  } catch (first) {
    // The stricter reminder only helps MALFORMED OUTPUT (zod miss / no JSON found). For a
    // missing key, an upstream 429, or the shared-deadline timeout, a second call cannot
    // help — surface the first, most-specific error immediately instead of masking it.
    const malformedOutput = first instanceof ZodError || first instanceof MalformedOutputError;
    if (!malformedOutput) throw first;
    logError("ERR_INTERPRET_RETRY", first, { model: modelId });
    return await once("\n\n再次提醒:只回傳合法的 JSON 物件本身,第一個字元必須是 {、最後一個字元必須是 }。");
  }
}
