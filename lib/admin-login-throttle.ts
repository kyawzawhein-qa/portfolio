import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";

const GLOBAL_KEY = "global";
const IP_KEY_PREFIX = "ip:";

/** First lockout after this many failures in the current window chain. */
const LOCKOUT_THRESHOLD = 5;
const BASE_LOCKOUT_MS = 30_000;
const MAX_LOCKOUT_MS = 15 * 60_000;
const FAILURE_WINDOW_MS = 15 * 60_000;

export type ThrottleCheckResult =
  | { allowed: true }
  | { allowed: false; retryAfterMs: number };

function hashIpForStorage(ip: string, pepper: string): string {
  return createHash("sha256").update(`${ip}:${pepper}`, "utf8").digest("hex");
}

function lockoutDurationMs(failures: number): number {
  if (failures < LOCKOUT_THRESHOLD) return 0;
  const exponent = failures - LOCKOUT_THRESHOLD;
  const ms = BASE_LOCKOUT_MS * Math.pow(2, exponent);
  return Math.min(ms, MAX_LOCKOUT_MS);
}

async function getRow(key: string) {
  return prisma.adminLoginThrottle.findUnique({ where: { key } });
}

async function upsertFailure(key: string, now: Date) {
  const existing = await getRow(key);
  let failures = 1;
  if (existing) {
    const windowExpired = now.getTime() - existing.updatedAt.getTime() > FAILURE_WINDOW_MS;
    failures = windowExpired ? 1 : existing.failures + 1;
  }
  const lockMs = lockoutDurationMs(failures);
  const lockedUntil = lockMs > 0 ? new Date(now.getTime() + lockMs) : null;

  await prisma.adminLoginThrottle.upsert({
    where: { key },
    create: { key, failures, lockedUntil },
    update: { failures, lockedUntil }
  });
}

async function isKeyLocked(key: string, now: Date): Promise<number | null> {
  const row = await getRow(key);
  if (!row?.lockedUntil) return null;
  if (row.lockedUntil.getTime() <= now.getTime()) return null;
  return row.lockedUntil.getTime() - now.getTime();
}

export async function checkAdminLoginAllowed(ip: string, pepper: string): Promise<ThrottleCheckResult> {
  const now = new Date();
  const ipKey = `${IP_KEY_PREFIX}${hashIpForStorage(ip, pepper)}`;

  const waits = await Promise.all([isKeyLocked(GLOBAL_KEY, now), isKeyLocked(ipKey, now)]);
  const maxWait = Math.max(0, ...waits.filter((w): w is number => w !== null));
  if (maxWait > 0) {
    return { allowed: false, retryAfterMs: maxWait };
  }
  return { allowed: true };
}

export async function recordAdminLoginFailure(ip: string, pepper: string): Promise<void> {
  const now = new Date();
  const ipKey = `${IP_KEY_PREFIX}${hashIpForStorage(ip, pepper)}`;
  await upsertFailure(GLOBAL_KEY, now);
  await upsertFailure(ipKey, now);
}

export async function clearAdminLoginFailures(ip: string, pepper: string): Promise<void> {
  const ipKey = `${IP_KEY_PREFIX}${hashIpForStorage(ip, pepper)}`;
  await prisma.adminLoginThrottle.deleteMany({
    where: { key: { in: [GLOBAL_KEY, ipKey] } }
  });
}

/** @internal test helpers */
export const adminLoginThrottleInternals = {
  lockoutDurationMs,
  hashIpForStorage,
  LOCKOUT_THRESHOLD
};