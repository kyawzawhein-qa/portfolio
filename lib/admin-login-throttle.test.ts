import { describe, expect, it } from "vitest";
import { adminLoginThrottleInternals } from "@/lib/admin-login-throttle";

describe("admin login throttle backoff", () => {
  it("does not lock before threshold", () => {
    expect(adminLoginThrottleInternals.lockoutDurationMs(4)).toBe(0);
  });

  it("applies exponential lockout from threshold", () => {
    expect(adminLoginThrottleInternals.lockoutDurationMs(5)).toBe(30_000);
    expect(adminLoginThrottleInternals.lockoutDurationMs(6)).toBe(60_000);
    expect(adminLoginThrottleInternals.lockoutDurationMs(7)).toBe(120_000);
  });

  it("caps lockout duration", () => {
    expect(adminLoginThrottleInternals.lockoutDurationMs(20)).toBe(15 * 60_000);
  });

  it("hashes IPs with pepper", () => {
    const a = adminLoginThrottleInternals.hashIpForStorage("203.0.113.1", "pepper");
    const b = adminLoginThrottleInternals.hashIpForStorage("203.0.113.1", "pepper");
    const c = adminLoginThrottleInternals.hashIpForStorage("203.0.113.1", "other");
    expect(a).toBe(b);
    expect(a).not.toBe(c);
  });
});