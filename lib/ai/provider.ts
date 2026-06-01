import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

const NIM_BASE_URL = "https://integrate.api.nvidia.com/v1";

/**
 * Thin, swappable wrapper over NVIDIA NIM (OpenAI-compatible). Server-only —
 * never import from a client component (it reads the secret key).
 *
 * `transformRequestBody` injects `chat_template_kwargs: { enable_thinking: false }`
 * at the TOP LEVEL of the request body for ALL models. Verified 2026-05-29: this —
 * not the old "detailed thinking off" system directive — is how Nemotron 3 suppresses
 * <think> traces over the OpenAI-compatible endpoint. It is sent unconditionally
 * because it is harmless for non-reasoning models on NIM (an unrecognised
 * chat_template kwarg is ignored) and closes the gap where a reasoning model not
 * flagged in the allowlist would otherwise leak <think>.
 */
export function getNim() {
  const apiKey = process.env.NVIDIA_NIM_API_KEY;
  if (!apiKey) {
    throw new Error("NVIDIA_NIM_API_KEY is not configured");
  }
  return createOpenAICompatible({
    name: "nim",
    baseURL: NIM_BASE_URL,
    apiKey,
    transformRequestBody: (args) => ({
      ...args,
      chat_template_kwargs: { enable_thinking: false },
    }),
  });
}

/** NVIDIA's tuning guidance for these models: temperature 1.0, top_p 0.95 across tasks. */
export const NIM_SAMPLING = { temperature: 1.0, topP: 0.95 } as const;
