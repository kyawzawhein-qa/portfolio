import { dailyVisitorHash, utcDayString } from "@/lib/analytics/hash";
import { getClientIpFromHeaders } from "@/lib/client-ip";
import { sanitizeForLog } from "@/lib/security/sanitize";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 120;

export type RateLimitResult = { ok: true } | { ok: false; retryAfterSec: number };

export function rateLimitAnalytics(headers: Headers): RateLimitResult {
  const salt = process.env.VISITOR_HASH_SALT;
  if (!salt) return { ok: true };

  const ip = getClientIpFromHeaders(headers) ?? "";
  if (!ip) return { ok: true };

  const key = dailyVisitorHash(ip, salt, utcDayString());
  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + WINDOW_MS };
    buckets.set(key, bucket);
  }

  bucket.count += 1;
  if (bucket.count > MAX_REQUESTS) {
    const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    if (process.env.NODE_ENV !== "test") {
      console.warn(`analytics rate limit: key=${sanitizeForLog(key.slice(0, 16))}`);
    }
    return { ok: false, retryAfterSec };
  }

  return { ok: true };
}

/** Test helper */
export function _resetRateLimitsForTests() {
  buckets.clear();
}