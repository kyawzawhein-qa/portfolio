import { dailyVisitorHash, utcDayString } from "@/lib/analytics/hash";
import { type AnalyticsIpOptions, getAnalyticsClientIp } from "@/lib/analytics/request-ip";
import { dailyVisitorHashFromUserAgent } from "@/lib/analytics/hash";
import { sanitizeUserAgent } from "@/lib/security/sanitize";
import { prisma } from "@/lib/prisma";
import { sanitizeForLog } from "@/lib/security/sanitize";

const WINDOW_MS = 60_000;
const MAX_PER_IP = 60;
const MAX_GLOBAL = 8_000;
const GLOBAL_KEY = "__global__";

export type RateLimitResult = { ok: true } | { ok: false; retryAfterSec: number; scope: "ip" | "global" };

async function consumeDb(bucketKey: string, max: number): Promise<RateLimitResult> {
  const now = new Date();
  const row = await prisma.analyticsRateLimit.findUnique({ where: { bucketKey } });

  if (!row || row.resetAt <= now) {
    const resetAt = new Date(now.getTime() + WINDOW_MS);
    await prisma.analyticsRateLimit.upsert({
      where: { bucketKey },
      create: { bucketKey, count: 1, resetAt },
      update: { count: 1, resetAt }
    });
    return { ok: true };
  }

  if (row.count >= max) {
    const retryAfterSec = Math.max(1, Math.ceil((row.resetAt.getTime() - now.getTime()) / 1000));
    return { ok: false, retryAfterSec, scope: bucketKey === GLOBAL_KEY ? "global" : "ip" };
  }

  await prisma.analyticsRateLimit.update({
    where: { bucketKey },
    data: { count: { increment: 1 } }
  });
  return { ok: true };
}

export async function rateLimitAnalytics(
  headers: Headers,
  ipOptions: AnalyticsIpOptions = {}
): Promise<RateLimitResult> {
  const salt = process.env.VISITOR_HASH_SALT;
  if (!salt) return { ok: true };

  const globalResult = await consumeDb(GLOBAL_KEY, MAX_GLOBAL);
  if (!globalResult.ok) {
    if (process.env.NODE_ENV !== "test") {
      console.warn("analytics rate limit: scope=global");
    }
    return globalResult;
  }

  const ip = getAnalyticsClientIp(headers, ipOptions);
  const day = utcDayString();
  const key = ip
    ? dailyVisitorHash(ip, salt, day)
    : dailyVisitorHashFromUserAgent(sanitizeUserAgent(headers.get("user-agent")) ?? "unknown", salt, day);
  const ipResult = await consumeDb(key, MAX_PER_IP);
  if (!ipResult.ok && process.env.NODE_ENV !== "test") {
    console.warn(`analytics rate limit: scope=ip key=${sanitizeForLog(key.slice(0, 12))}`);
  }
  return ipResult;
}

/** Test helper */
export async function _resetRateLimitsForTests() {
  try {
    await prisma.analyticsRateLimit.deleteMany({});
  } catch {
    /* table may not exist in bare tests */
  }
}