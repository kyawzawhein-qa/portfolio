import { describe, expect, it } from "vitest";
import { dailyVisitorHash, utcDayString } from "@/lib/analytics/hash";

describe("dailyVisitorHash", () => {
  it("rotates when the UTC day changes", () => {
    const a = dailyVisitorHash("203.0.113.1", "test-salt", "2026-01-01");
    const b = dailyVisitorHash("203.0.113.1", "test-salt", "2026-01-02");
    expect(a).not.toBe(b);
  });

  it("is stable for same day, ip, and salt", () => {
    expect(dailyVisitorHash("203.0.113.1", "salt", "2026-06-01")).toBe(
      dailyVisitorHash("203.0.113.1", "salt", "2026-06-01")
    );
  });

  it("utcDayString returns YYYY-MM-DD", () => {
    expect(utcDayString(new Date("2026-03-15T23:00:00.000Z"))).toBe("2026-03-15");
  });
});