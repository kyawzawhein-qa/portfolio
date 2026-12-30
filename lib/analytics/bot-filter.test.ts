import { describe, expect, it } from "vitest";
import { isLikelyBot } from "@/lib/bot-detect";

describe("isLikelyBot", () => {
  it("flags googlebot", () => {
    expect(isLikelyBot("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)")).toBe(true);
  });

  it("allows a normal browser UA", () => {
    expect(
      isLikelyBot(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/122.0.0.0 Safari/537.36"
      )
    ).toBe(false);
  });
});