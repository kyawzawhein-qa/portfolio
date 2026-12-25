import { describe, expect, it, beforeEach } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  adminLoginThrottleInternals,
  checkAdminLoginAllowed,
  recordAdminLoginFailure
} from "@/lib/admin-login-throttle";

const PEPPER = "test-throttle-pepper-32-characters-min";

describe("admin login throttle backoff", () => {
  it("does not lock IP before threshold", () => {
    expect(adminLoginThrottleInternals.ipLockoutDurationMs(4)).toBe(0);
  });

  it("applies exponential IP lockout from threshold", () => {
    expect(adminLoginThrottleInternals.ipLockoutDurationMs(5)).toBe(30_000);
    expect(adminLoginThrottleInternals.ipLockoutDurationMs(6)).toBe(60_000);
    expect(adminLoginThrottleInternals.ipLockoutDurationMs(7)).toBe(120_000);
  });

  it("caps IP lockout duration", () => {
    expect(adminLoginThrottleInternals.ipLockoutDurationMs(20)).toBe(15 * 60_000);
  });

  it("hashes IPs with pepper", () => {
    const a = adminLoginThrottleInternals.hashIpForStorage("203.0.113.1", "pepper");
    const b = adminLoginThrottleInternals.hashIpForStorage("203.0.113.1", "pepper");
    const c = adminLoginThrottleInternals.hashIpForStorage("203.0.113.1", "other");
    expect(a).toBe(b);
    expect(a).not.toBe(c);
  });

  it("global slowdown increases only after high volume", () => {
    expect(adminLoginThrottleInternals.globalSlowdownMs(49)).toBe(0);
    expect(adminLoginThrottleInternals.globalSlowdownMs(50)).toBe(0);
    expect(adminLoginThrottleInternals.globalSlowdownMs(51)).toBe(100);
  });
});

describe("admin login throttle persistence", () => {
  beforeEach(async () => {
    await prisma.adminLoginThrottle.deleteMany();
  });

  it("does not hard-lock a clean IP after failures from other IPs", async () => {
    for (let i = 0; i < 6; i += 1) {
      await recordAdminLoginFailure(`attacker-${i}`, PEPPER);
    }

    const clean = await checkAdminLoginAllowed("clean-admin-ip", PEPPER);
    expect(clean.allowed).toBe(true);
  });

  it("still hard-locks the attacking IP after repeated failures", async () => {
    const attackerIp = "203.0.113.99";
    for (let i = 0; i < 5; i += 1) {
      await recordAdminLoginFailure(attackerIp, PEPPER);
    }

    const blocked = await checkAdminLoginAllowed(attackerIp, PEPPER);
    expect(blocked.allowed).toBe(false);
    if (!blocked.allowed) {
      expect(blocked.retryAfterMs).toBeGreaterThan(0);
    }
  });
});