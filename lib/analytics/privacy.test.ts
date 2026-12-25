import { describe, expect, it } from "vitest";
import { headersIndicateNoTrack } from "@/lib/analytics/privacy";

describe("headersIndicateNoTrack", () => {
  it("respects DNT: 1", () => {
    const h = new Headers({ DNT: "1" });
    expect(headersIndicateNoTrack(h)).toBe(true);
  });

  it("respects Sec-GPC: 1", () => {
    const h = new Headers({ "Sec-GPC": "1" });
    expect(headersIndicateNoTrack(h)).toBe(true);
  });

  it("allows normal requests", () => {
    expect(headersIndicateNoTrack(new Headers())).toBe(false);
  });
});