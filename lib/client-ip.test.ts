import { describe, expect, it } from "vitest";
import { getClientIpFromHeaders } from "@/lib/client-ip";

describe("getClientIpFromHeaders", () => {
  it("prefers cf-connecting-ip", () => {
    const headers = new Headers({
      "cf-connecting-ip": "203.0.113.10",
      "x-forwarded-for": "198.51.100.2, 10.0.0.1"
    });
    expect(getClientIpFromHeaders(headers)).toBe("203.0.113.10");
  });

  it("uses right-most X-Forwarded-For hop when CF header absent", () => {
    const headers = new Headers({
      "x-forwarded-for": "198.51.100.2, 10.0.0.5"
    });
    expect(getClientIpFromHeaders(headers)).toBe("10.0.0.5");
  });

  it("falls back to x-real-ip", () => {
    const headers = new Headers({ "x-real-ip": "192.0.2.44" });
    expect(getClientIpFromHeaders(headers)).toBe("192.0.2.44");
  });
});