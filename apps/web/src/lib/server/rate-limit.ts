const WINDOW_MS = 60_000;
const LIMIT = 5;

const attempts = new Map<string, { count: number; resetAt: number }>();

/** Fixed window per key. True once that key is over budget inside the current minute. */
export function isRateLimited(key: string): boolean {
  const now = Date.now();
  const seen = attempts.get(key);

  if (!seen || now >= seen.resetAt) {
    // ponytail: per-instance memory only, resets on redeploy; move to a shared store if it is ever abused.
    if (attempts.size > 5000)
      for (const [stale, entry] of attempts) if (now >= entry.resetAt) attempts.delete(stale);
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }

  seen.count += 1;
  return seen.count > LIMIT;
}
