/**
 * Coarse in-memory per-IP rate limit for /api/chat. This is a best-effort abuse
 * guard so the server-side NIM key can't be drained by direct API calls — NOT a
 * durable limiter (serverless instances each keep their own map and reset on cold
 * start). The ≤10/day business rule stays client-side; this just caps burst abuse.
 */
const WINDOW_MS = 60_000;
// A real user in this UI sends well under 10 turns/min; 8 is generous for legit
// use but tight against scripted NIM-key-drain abuse.
const MAX_PER_WINDOW = 8;
const MAX_TRACKED_IPS = 5000;

const hits = new Map<string, number[]>();

/** Returns true if the request is allowed, false if it should be rate-limited. */
export function allowRequest(ip: string, now: number = Date.now()): boolean {
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(ip, recent);
    return false;
  }
  recent.push(now);
  hits.set(ip, recent);

  // Opportunistic cleanup so the map can't grow unbounded.
  if (hits.size > MAX_TRACKED_IPS) {
    for (const [k, v] of hits) {
      if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
    }
  }
  return true;
}

/** Extract a best-effort client IP from proxy headers (Vercel sets x-forwarded-for). */
export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}
