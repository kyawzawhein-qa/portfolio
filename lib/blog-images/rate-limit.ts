type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

const WINDOW_MS = 60_000;
const MAX_UPLOADS_PER_WINDOW = 30;

export function checkUploadRateLimit(key: string): { ok: true } | { ok: false; error: string } {
  const now = Date.now();
  const existing = buckets.get(key);
  if (!existing || now >= existing.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { ok: true };
  }
  if (existing.count >= MAX_UPLOADS_PER_WINDOW) {
    return { ok: false, error: "Too many uploads. Wait a minute and try again." };
  }
  existing.count += 1;
  return { ok: true };
}