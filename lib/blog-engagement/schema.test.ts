import { describe, expect, it } from "vitest";
import {
  parseCommentBody,
  parseCommentName,
  parsePostSlug,
  parseReactionKey,
  parseTurnstileToken
} from "@/lib/blog-engagement/schema";

const XSS_SAMPLES = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  'javascript:alert(1)',
  "<\u0069mg onerror=alert(1) src=x>"
];

const SQLI_SAMPLES = ["'; DROP TABLE BlogComment;--", "1 OR 1=1", "admin'--"];

describe("parsePostSlug", () => {
  it("rejects traversal and invalid slugs", () => {
    expect(parsePostSlug("../etc/passwd").ok).toBe(false);
    expect(parsePostSlug("bad_slug!").ok).toBe(false);
    expect(parsePostSlug("UPPER").ok).toBe(true);
    expect(parsePostSlug("valid-slug-1").ok).toBe(true);
  });
});

describe("parseReactionKey", () => {
  it("allowlists reactions only", () => {
    expect(parseReactionKey("heart").ok).toBe(true);
    expect(parseReactionKey("<script>").ok).toBe(false);
    expect(parseReactionKey("'; drop table--").ok).toBe(false);
  });
});

describe("parseCommentName", () => {
  it("rejects XSS and SQLi payloads", () => {
    for (const payload of XSS_SAMPLES) {
      expect(parseCommentName(payload).ok).toBe(false);
    }
    for (const payload of SQLI_SAMPLES) {
      expect(parseCommentName(payload).ok).toBe(false);
    }
    expect(parseCommentName("Kyaw").ok).toBe(true);
  });
});

describe("parseCommentBody", () => {
  it("rejects HTML tags but keeps plain text", () => {
    for (const payload of XSS_SAMPLES) {
      expect(parseCommentBody(payload).ok).toBe(false);
    }
    expect(parseCommentBody("Hello\n\nWorld").ok).toBe(true);
    for (const payload of SQLI_SAMPLES) {
      const parsed = parseCommentBody(payload);
      expect(parsed.ok).toBe(true);
      if (parsed.ok) expect(parsed.value).not.toContain("<");
    }
  });
});

describe("parseTurnstileToken", () => {
  it("limits charset and length", () => {
    expect(parseTurnstileToken("abc.def-123_").ok).toBe(true);
    expect(parseTurnstileToken("X000.DUMMY.TOKEN.abc+xyz/=").ok).toBe(true);
    expect(parseTurnstileToken("").ok).toBe(false);
    expect(parseTurnstileToken("a".repeat(3000)).ok).toBe(false);
  });
});