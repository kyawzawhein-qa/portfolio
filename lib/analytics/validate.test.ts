import { describe, expect, it } from "vitest";
import { parseBeaconBody, parseCollectBody } from "@/lib/analytics/validate";

const XSS = '<script>alert(1)</script>';
const SQLI = "1' OR '1'='1";

describe("parseCollectBody", () => {
  it("rejects unknown fields", () => {
    const r = parseCollectBody({
      event: "pageview",
      path: "/",
      sessionKey: "abcd1234-abcd",
      evil: true
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("unknown_field");
  });

  it("rejects XSS in path", () => {
    const r = parseCollectBody({
      event: "pageview",
      path: `/${XSS}`,
      sessionKey: "abcd1234-abcd"
    });
    expect(r.ok).toBe(false);
  });

  it("rejects SQLi in session key", () => {
    const r = parseCollectBody({
      event: "pageview",
      path: "/blog",
      sessionKey: SQLI
    });
    expect(r.ok).toBe(false);
  });

  it("rejects malicious referrer", () => {
    const r = parseCollectBody({
      event: "pageview",
      path: "/",
      sessionKey: "abcd1234-abcd",
      referrer: `javascript:${XSS}`
    });
    expect(r.ok).toBe(false);
  });

  it("accepts safe payload", () => {
    const r = parseCollectBody({
      event: "pageview",
      path: "/blog/hello",
      sessionKey: "sess-1234-abcd",
      pageUrl: "https://example.com/blog?utm_source=twitter",
      referrer: "https://google.com/search",
      language: "en-US",
      isLanding: true
    });
    expect(r.ok).toBe(true);
  });
});

describe("parseBeaconBody", () => {
  it("rejects unknown fields", () => {
    const r = parseBeaconBody({
      event: "page_duration",
      viewId: 1,
      sessionKey: "abcd1234-abcd",
      durationMs: 100,
      drop: 1
    });
    expect(r.ok).toBe(false);
  });

  it("rejects invalid viewId", () => {
    const r = parseBeaconBody({
      event: "page_duration",
      viewId: -1,
      sessionKey: "abcd1234-abcd",
      durationMs: 100
    });
    expect(r.ok).toBe(false);
  });
});