const KEY = "mengzhi:last-interpret-date";
const listeners = new Set<() => void>();

/** Local date key (device timezone) — the "one dream a day" window resets at local midnight. */
function todayKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

/**
 * SOFT once-per-day gate, exposed as a tiny external store so React 19 components can
 * read it via useSyncExternalStore (no setState-in-effect, no hydration mismatch).
 *
 * Intentionally client-side and honest: clearing localStorage bypasses it. The point is
 * a gentle "物以稀為貴" cadence, not enforcement — the launch engine wants the tool to
 * spread, so this never hard-blocks (the server doesn't gate); the UI just shows a note.
 */
export function hasInterpretedToday(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(KEY) === todayKey();
  } catch {
    return false;
  }
}

export function markInterpretedToday(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, todayKey());
  } catch {
    /* ignore — private mode / storage disabled */
  }
  listeners.forEach((l) => l());
}

/** Subscribe to usage changes (fires after markInterpretedToday). Returns an unsubscribe fn. */
export function subscribeUsage(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
