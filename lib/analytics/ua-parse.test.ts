import { describe, expect, it } from "vitest";
import { parseUserAgent } from "@/lib/analytics/ua-parse";

describe("parseUserAgent", () => {
  it("detects mobile Chrome on Android", () => {
    const ua =
      "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36";
    expect(parseUserAgent(ua)).toMatchObject({
      deviceType: "mobile",
      osName: "Android",
      browserName: "Chrome"
    });
  });

  it("detects desktop Safari on macOS", () => {
    const ua =
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15";
    expect(parseUserAgent(ua)).toMatchObject({
      deviceType: "desktop",
      osName: "macOS",
      browserName: "Safari"
    });
  });
});