import { APICallError } from "ai";
import { resolveModel, isAllowedModel } from "@/lib/ai/models";
import { interpretDream } from "@/lib/ai/interpret";
import type { DreamInput } from "@/lib/ai/dream-schema";
import { allowRequest, clientIp } from "@/lib/ai/rate-limit";
import { logError } from "@/lib/log";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BODY_BYTES = 64 * 1024;
const MAX_DREAM_CHARS = 4000;
const MAX_CONTEXT_CHARS = 800;
const MIN_DREAM_CHARS = 4;

// IMPORTANT: the body carries the user's dream + recent-life context. This is private.
// NEVER log the body — only stable error codes via logError.
interface InterpretBody {
  dream?: unknown;
  context?: unknown;
  model?: unknown;
}

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

/** Coerce an unknown to a trimmed string capped at `max` chars (defends prompt size). */
function str(v: unknown, max: number): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export async function POST(req: Request) {
  const ip = clientIp(req);
  if (!allowRequest(ip)) {
    return Response.json({ error: "請求過於頻繁,請稍後再試。" }, { status: 429 });
  }

  // Real byte cap (Content-Length is spoofable / absent under chunked encoding).
  let raw: ArrayBuffer;
  try {
    raw = await req.arrayBuffer();
  } catch {
    return Response.json({ error: "invalid body" }, { status: 400 });
  }
  if (raw.byteLength > MAX_BODY_BYTES) {
    return Response.json({ error: "夢境內容太長了,精簡一點再試試。" }, { status: 413 });
  }

  let body: InterpretBody;
  try {
    body = JSON.parse(new TextDecoder().decode(raw)) as InterpretBody;
  } catch {
    return Response.json({ error: "invalid JSON" }, { status: 400 });
  }

  const dream = str(body.dream, MAX_DREAM_CHARS);
  if (dream.length < MIN_DREAM_CHARS) {
    return Response.json({ error: "再多描述一點你的夢吧,這樣才解得準。" }, { status: 400 });
  }

  const ctxObj = isObj(body.context) ? body.context : {};
  const input: DreamInput = {
    dream,
    context: {
      recent: str(ctxObj.recent, MAX_CONTEXT_CHARS),
      mood: str(ctxObj.mood, MAX_CONTEXT_CHARS),
      recurring: str(ctxObj.recurring, MAX_CONTEXT_CHARS),
    },
  };

  if (body.model !== undefined && !isAllowedModel(body.model)) {
    logError("ERR_MODEL_FALLBACK", new Error(`requested model not allowed: ${String(body.model)}`));
  }
  const model = resolveModel(body.model);

  try {
    const reading = await interpretDream(model, input);
    return Response.json({ reading });
  } catch (err) {
    // Classify so the log code reflects the real cause (a missing env var on a fresh
    // deploy is a total outage that must be alertable, not buried as transient load),
    // and so we only blame "rate limit" when it's actually true.
    const timedOut = err instanceof Error && err.name === "TimeoutError";
    const rateLimited = APICallError.isInstance(err) && err.statusCode === 429;
    const configMissing = err instanceof Error && err.message.includes("NVIDIA_NIM_API_KEY");
    const code = configMissing
      ? "ERR_NIM_CONFIG"
      : rateLimited
        ? "ERR_NIM_RATE_LIMIT"
        : timedOut
          ? "ERR_INTERPRET_TIMEOUT"
          : APICallError.isInstance(err)
            ? "ERR_NIM_UPSTREAM"
            : "ERR_INTERPRET_BADOUTPUT";
    logError(code, err, { model });

    const userMsg = rateLimited
      ? "解夢的人有點多,稍等一下再回來試試。"
      : timedOut
        ? "這個夢解得有點久,再試一次看看。"
        : "解夢師暫時無法回應,深呼吸,過一會兒再回來試試。";
    return Response.json({ error: userMsg }, { status: rateLimited ? 429 : 503 });
  }
}
