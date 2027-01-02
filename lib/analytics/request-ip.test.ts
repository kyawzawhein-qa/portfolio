import { describe, expect, it } from "vitest";
import { getAnalyticsClientIp, shouldTrustProxyForwardedHeaders } from "@/lib/analytics/request-ip";

describe("getAnalyticsClientIp", () => {
  it("prefers cf-connecting-ip over x-forwarded-for", () => {
    const h = new Headers({
      "cf-connecting-ip": "203.0.113.10",
      "x-forwarded-for": "198.51.100.1, 203.0.113.10"
    });
    expect(getAnalyticsClientIp(h)).toBe("203.0.113.10");
  });

  it("does not trust x-forwarded-for without a trusted proxy signal", () => {
    const h = new Headers({ "x-forwarded-for": "198.51.100.1" });
    expect(getAnalyticsClientIp(h)).toBeNull();
  });

  it("uses left-most x-forwarded-for when peer is loopback (Caddy)", () => {
    const h = new Headers({
      "x-forwarded-for": "198.51.100.42, 127.0.0.1",
      "x-forwarded-proto": "https",
      "x-forwarded-host": "kyawzawhein.com"
    });
    expect(getAnalyticsClientIp(h, { peerAddress: "127.0.0.1" })).toBe("198.51.100.42");
  });

  it("trusts Caddy-style forwarded headers when proto and host are set", () => {
    const h = new Headers({
      "x-forwarded-for": "198.51.100.7",
      "x-forwarded-proto": "https",
      "x-forwarded-host": "test.kyawzawhein.com"
    });
    expect(shouldTrustProxyForwardedHeaders(h)).toBe(true);
    expect(getAnalyticsClientIp(h)).toBe("198.51.100.7");
  });

  it("falls back to x-real-ip behind a trusted proxy", () => {
    const h = new Headers({
      "x-real-ip": "192.0.2.15",
      "x-forwarded-proto": "https",
      "x-forwarded-host": "example.com"
    });
    expect(getAnalyticsClientIp(h)).toBe("192.0.2.15");
  });
});