import { APICallError } from "ai";

/**
 * Minimal server-side error log. NEVER pass the request body / dream text here —
 * dreams are private and must not be logged. Only stable error codes + the error's
 * CLASS + message + non-sensitive operator context (model id, NIM HTTP status).
 *
 * The error class is the single most diagnostic field: it cheaply separates a missing
 * API key from an upstream 429 from a model-output parse failure — so a total outage
 * (e.g. an unset env var on a fresh deploy) can be alerted on, not buried as "load".
 */
export function logError(code: string, err: unknown, ctx?: Record<string, unknown>): void {
  const name = err instanceof Error ? err.constructor.name : typeof err;
  const msg = err instanceof Error ? err.message : String(err);
  const extra: Record<string, unknown> = { ...ctx };
  if (APICallError.isInstance(err)) {
    extra.status = err.statusCode; // NIM's real HTTP status — not user content
    extra.retryable = err.isRetryable;
  }
  console.error(
    `[mengzhi] ${code} ${name}: ${msg}`,
    Object.keys(extra).length ? extra : "",
  );
}
