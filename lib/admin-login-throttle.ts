import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";

const GLOBAL_KEY = "global";
const IP_KEY_PREFIX = "ip:";

/** Per-IP hard lockout after this many failures in the current window. */
export const IP_LOCKOUT_THRESHOLD = 5;
const BASE_LOCKOUT_MS = 30_000;
const MAX_LOCKOUT_MS = 15 * 60_000;
const FAILURE_WINDOW_MS = 15 * 60_000;

/** Global attack volume: slowdown only (no hard lock). */
export const GLOBAL_SLOWDOWN_THRESHOLD = 50;
const GLOBAL_SLOWDOWN_MS_PER_FAILURE = 100;
const GLOBAL_SLOWDOWN_MAX_MS = 5_000;

const UPSERT_MAX_ATTEMPTS = 5;

export type ThrottleCheckResult =
  | { allowed: true }
  | { allowed: false; retryAfterMs: number };

function hashIpForStorage(ip: string, pepper: string): string {
  return createHash("sha256").update(`${ip}:${pepper}`, "utf8").digest("hex");
}

function ipLockoutDurationMs(failures: number): number {
  if (failures < IP_LOCKOUT_THRESHOLD) return 0;
  const exponent = failures - IP_LOCKOUT_THRESHOLD;
  const ms = BASE_LOCKOUT_MS * Math.pow(2, exponent);
  return Math.min(ms, MAX_LOCKOUT_MS);
}

function windowExpired(updatedAt: Date, now: Date): boolean {
  return now.getTime() - updatedAt.getTime() > FAILURE_WINDOW_MS;
}

function isPrismaUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: string }).code === "P2002"
  );
}

async function getRow(key: string) {
  return prisma.adminLoginThrottle.findUnique({ where: { key } });
}

async function upsertThrottleRow(
  key: string,
  now: Date,
  compute: (existingFailures: number, resetWindow: boolean) => { failures: number; lockedUntil: Date | null }
): Promise<void> {
  for (let attempt = 0; attempt < UPSERT_MAX_ATTEMPTS; attempt++) {
    try {
      await prisma.$transaction(async (tx) => {
        const existing = await tx.adminLoginThrottle.findUnique({ where: { key } });
        const resetWindow = existing ? windowExpired(existing.updatedAt, now) : true;
        const priorFailures = existing && !resetWindow ? existing.failures : 0;
        const { failures, lockedUntil } = compute(priorFailures, resetWindow);

        await tx.adminLoginThrottle.upsert({
          where: { key },
          create: { key, failures, lockedUntil, updatedAt: now },
          update: { failures, lockedUntil, updatedAt: now }
        });
      });
      return;
    } catch (error: unknown) {
      if (!isPrismaUniqueViolation(error) || attempt === UPSERT_MAX_ATTEMPTS - 1) {
        throw error;
      }
    }
  }
}

async function incrementIpFailure(ipKey: string, now: Date): Promise<void> {
  await upsertThrottleRow(ipKey, now, (priorFailures) => {
    const failures = priorFailures + 1;
    const lockMs = ipLockoutDurationMs(failures);
    const lockedUntil = lockMs > 0 ? new Date(now.getTime() + lockMs) : null;
    return { failures, lockedUntil };
  });
}

async function incrementGlobalFailure(now: Date): Promise<void> {
  await upsertThrottleRow(GLOBAL_KEY, now, (priorFailures) => ({
    failures: priorFailures + 1,
    lockedUntil: null
  }));
}

function globalSlowdownMs(failures: number): number {
  if (failures < GLOBAL_SLOWDOWN_THRESHOLD) return 0;
  const over = failures - GLOBAL_SLOWDOWN_THRESHOLD;
  return Math.min(over * GLOBAL_SLOWDOWN_MS_PER_FAILURE, GLOBAL_SLOWDOWN_MAX_MS);
}

async function isIpLocked(ipKey: string, now: Date): Promise<number | null> {
  const row = await getRow(ipKey);
  if (!row?.lockedUntil) return null;
  if (row.lockedUntil.getTime() <= now.getTime()) return null;
  return row.lockedUntil.getTime() - now.getTime();
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function checkAdminLoginAllowed(ip: string, pepper: string): Promise<ThrottleCheckResult> {
  const now = new Date();
  const ipKey = `${IP_KEY_PREFIX}${hashIpForStorage(ip, pepper)}`;

  const ipWait = await isIpLocked(ipKey, now);
  if (ipWait !== null) {
    return { allowed: false, retryAfterMs: ipWait };
  }

  const globalRow = await getRow(GLOBAL_KEY);
  if (globalRow && !windowExpired(globalRow.updatedAt, now)) {
    const delayMs = globalSlowdownMs(globalRow.failures);
    if (delayMs > 0) {
      await sleep(delayMs);
    }
  }

  return { allowed: true };
}

export async function recordAdminLoginFailure(ip: string, pepper: string): Promise<void> {
  const now = new Date();
  const ipKey = `${IP_KEY_PREFIX}${hashIpForStorage(ip, pepper)}`;
  await incrementGlobalFailure(now);
  await incrementIpFailure(ipKey, now);
}

export async function clearAdminLoginFailures(ip: string, pepper: string): Promise<void> {
  const ipKey = `${IP_KEY_PREFIX}${hashIpForStorage(ip, pepper)}`;
  await prisma.adminLoginThrottle.deleteMany({
    where: { key: ipKey }
  });
}

/** @internal test helpers */
export const adminLoginThrottleInternals = {
  ipLockoutDurationMs,
  globalSlowdownMs,
  hashIpForStorage,
  IP_LOCKOUT_THRESHOLD,
  GLOBAL_SLOWDOWN_THRESHOLD
};