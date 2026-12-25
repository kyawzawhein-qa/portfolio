import { describe, expect, it, beforeEach } from "vitest";
import { _resetRateLimitsForTests, rateLimitAnalytics } from "@/lib/analytics/rate-limit";

describe("rateLimitAnalytics", () => {
  beforeEach(() => {
    _resetRateLimitsForTests();
    process.env.VISITOR_HASH_SALT = "test-salt";
  });

  it("limits by hashed IP", () => {
    const h = new Headers({ "cf-connecting-ip": "203.0.113.55" });
    let last = rateLimitAnalytics(h);
    for (let i = 0; i < 65; i++) {
      last = rateLimitAnalytics(h);
    }
    expect(last.ok).toBe(false);
    if (!last.ok) expect(last.scope).toBe("ip");
  });
});