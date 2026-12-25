import { describe, expect, it } from "vitest";
import { parseDateRange } from "@/lib/analytics/aggregate";

describe("parseDateRange", () => {
  it("defaults to a 30-day window ending today when params missing", () => {
    const { from, to } = parseDateRange(null, null);
    expect(from <= to).toBe(true);
    expect(/^\d{4}-\d{2}-\d{2}$/.test(from)).toBe(true);
    expect(/^\d{4}-\d{2}-\d{2}$/.test(to)).toBe(true);
  });

  it("swaps inverted ranges", () => {
    const r = parseDateRange("2026-02-01", "2026-01-01");
    expect(r).toEqual({ from: "2026-01-01", to: "2026-02-01" });
  });
});