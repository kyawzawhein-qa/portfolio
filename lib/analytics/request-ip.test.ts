import { describe, expect, it } from "vitest";
import { getAnalyticsClientIp } from "@/lib/analytics/request-ip";

describe("getAnalyticsClientIp", () => {
  it("prefers cf-connecting-ip over x-forwarded-for", () => {
    const h = new Headers({
      "cf-connecting-ip": "203.0.113.10",
      "x-forwarded-for": "198.51.100.1, 203.0.113.10"
    });
    expect(getAnalyticsClientIp(h)).toBe("203.0.113.10");
  });

  it("does not trust x-forwarded-for alone", () => {
    const h = new Headers({ "x-forwarded-for": "198.51.100.1" });
    expect(getAnalyticsClientIp(h)).toBeNull();
  });
});