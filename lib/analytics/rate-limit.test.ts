import { describe, expect, it, beforeEach } from "vitest";
import { _resetRateLimitsForTests, rateLimitAnalytics } from "@/lib/analytics/rate-limit";

describe("rateLimitAnalytics", () => {
  beforeEach(async () => {
    process.env.VISITOR_HASH_SALT = "test-salt";
    process.env.DATABASE_URL = process.env.DATABASE_URL || "file:./dev.db";
    await _resetRateLimitsForTests();
  });

  it("limits by hashed IP", async () => {
    const h = new Headers({ "cf-connecting-ip": "203.0.113.55" });
    let last = await rateLimitAnalytics(h);
    for (let i = 0; i < 65; i++) {
      last = await rateLimitAnalytics(h);
    }
    expect(last.ok).toBe(false);
    if (!last.ok) expect(last.scope).toBe("ip");
  }, 20_000);
});