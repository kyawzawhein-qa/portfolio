import { prisma } from "@/lib/prisma";

export type DbRateLimitConfig = {
  windowMs: number;
  max: number;
};

function windowStartFor(nowMs: number, windowMs: number): Date {
  return new Date(Math.floor(nowMs / windowMs) * windowMs);
}

/** Increment a persisted bucket; returns whether the action is allowed. */
export async function checkPersistedRateLimit(
  bucketKey: string,
  config: DbRateLimitConfig,
  nowMs = Date.now()
): Promise<{ ok: true } | { ok: false }> {
  const windowStart = windowStartFor(nowMs, config.windowMs);

  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.engagementRateBucket.findUnique({
      where: { bucketKey_windowStart: { bucketKey, windowStart } }
    });

    if (!existing) {
      try {
        await tx.engagementRateBucket.create({
          data: { bucketKey, windowStart, count: 1 }
        });
        return 1;
      } catch (error: unknown) {
        const code =
          typeof error === "object" && error && "code" in error ? (error as { code: string }).code : "";
        if (code !== "P2002") throw error;
        const raced = await tx.engagementRateBucket.findUnique({
          where: { bucketKey_windowStart: { bucketKey, windowStart } }
        });
        if (!raced) throw error;
        if (raced.count >= config.max) return raced.count + 1;
        const updated = await tx.engagementRateBucket.update({
          where: { bucketKey_windowStart: { bucketKey, windowStart } },
          data: { count: { increment: 1 } }
        });
        return updated.count;
      }
    }

    if (existing.count >= config.max) {
      return existing.count + 1;
    }

    const updated = await tx.engagementRateBucket.update({
      where: { bucketKey_windowStart: { bucketKey, windowStart } },
      data: { count: { increment: 1 } }
    });
    return updated.count;
  });

  return result <= config.max ? { ok: true } : { ok: false };
}

export const REACTION_RATE: DbRateLimitConfig = { windowMs: 60_000, max: 40 };
export const COMMENT_RATE_PER_POST: DbRateLimitConfig = { windowMs: 60 * 60_000, max: 6 };
export const COMMENT_RATE_GLOBAL: DbRateLimitConfig = { windowMs: 60 * 60_000, max: 20 };