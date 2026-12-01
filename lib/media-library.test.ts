import { describe, expect, it } from "vitest";
import { isSafeUploadRelativePath, shouldIncludeUploadEntry } from "@/lib/media-library";

describe("shouldIncludeUploadEntry", () => {
  it("skips directories and dotfiles", () => {
    expect(shouldIncludeUploadEntry("blog", true)).toBe(false);
    expect(shouldIncludeUploadEntry(".gitkeep", false)).toBe(false);
    expect(shouldIncludeUploadEntry("profile-1.jpg", false)).toBe(true);
  });
});

describe("isSafeUploadRelativePath", () => {
  it("allows root upload filenames", () => {
    expect(isSafeUploadRelativePath("resume-123.pdf")).toBe(true);
    expect(isSafeUploadRelativePath("../etc/passwd")).toBe(false);
  });

  it("allows blog webp paths only", () => {
    expect(isSafeUploadRelativePath("blog/abcdef0123456789abcd.webp")).toBe(true);
    expect(isSafeUploadRelativePath("blog/evil.exe")).toBe(false);
  });
});