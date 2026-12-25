import { dailyVisitorHash, utcDayString } from "@/lib/analytics/hash";
import { getAnalyticsClientIp } from "@/lib/analytics/request-ip";
import { sanitizeForLog } from "@/lib/security/sanitize";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const GLOBAL_KEY = "__global__";

const WINDOW_MS = 60_000;
const MAX_PER_IP = 60;
const MAX_GLOBAL = 8_000;

export type RateLimitResult = { ok: true } | { ok: false; retryAfterSec: number; scope: "ip" | "global" };

function bump(key: string, map: Map<string, Bucket>, max: number): RateLimitResult {
  const now = Date.now();
  let bucket = map.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + WINDOW_MS };
    map.set(key, bucket);
  }
  bucket.count += 1;
  if (bucket.count > max) {
    const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    return { ok: false, retryAfterSec, scope: key === GLOBAL_KEY ? "global" : "ip" };
  }
  return { ok: true };
}

export function rateLimitAnalytics(headers: Headers): RateLimitResult {
  const salt = process.env.VISITOR_HASH_SALT;
  if (!salt) return { ok: true };

  const globalResult = bump(GLOBAL_KEY, buckets, MAX_GLOBAL);
  if (!globalResult.ok) {
    if (process.env.NODE_ENV !== "test") {
      console.warn("analytics rate limit: scope=global");
    }
    return globalResult;
  }

  const ip = getAnalyticsClientIp(headers);
  if (!ip) return { ok: true };

  const key = dailyVisitorHash(ip, salt, utcDayString());
  const ipResult = bump(key, buckets, MAX_PER_IP);
  if (!ipResult.ok && process.env.NODE_ENV !== "test") {
    console.warn(`analytics rate limit: scope=ip key=${sanitizeForLog(key.slice(0, 12))}`);
  }
  return ipResult;
}

/** Test helper */
export function _resetRateLimitsForTests() {
  buckets.clear();
}