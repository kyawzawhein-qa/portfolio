import { describe, expect, it } from "vitest";
import { detectImageKind, validateImageUpload } from "@/lib/blog-images/validate";

describe("detectImageKind", () => {
  it("accepts jpeg magic bytes", () => {
    expect(detectImageKind(Buffer.from([0xff, 0xd8, 0xff, 0x00]))).toBe("jpeg");
  });

  it("accepts png magic bytes", () => {
    expect(detectImageKind(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("png");
  });

  it("rejects svg-like content", () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    expect(detectImageKind(svg)).toBeNull();
  });

  it("rejects oversized uploads", () => {
    const result = validateImageUpload(Buffer.from([0xff, 0xd8, 0xff]), 6 * 1024 * 1024);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/5 MB/);
  });
});