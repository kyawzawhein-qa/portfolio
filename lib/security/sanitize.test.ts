import { describe, expect, it } from "vitest";
import { escapeHtmlText, sanitizeForLog, sanitizePath, sanitizeUtmValue } from "@/lib/security/sanitize";

describe("sanitizePath", () => {
  it("rejects path traversal and script tags", () => {
    expect(sanitizePath("/../etc/passwd")).toBeNull();
    expect(sanitizePath("/<script>alert(1)</script>")).toBeNull();
    expect(sanitizePath("1' OR 1=1--")).toBeNull();
  });

  it("allows normal paths", () => {
    expect(sanitizePath("/blog/my-post")).toBe("/blog/my-post");
  });
});

describe("sanitizeUtmValue", () => {
  it("rejects angle brackets", () => {
    expect(sanitizeUtmValue("<img onerror=alert(1)>")).toBeNull();
  });
});

describe("escapeHtmlText", () => {
  it("escapes HTML for safe attribute rendering", () => {
    expect(escapeHtmlText(`<script>"'&</script>`)).toBe(
      "&lt;script&gt;&quot;&#39;&amp;&lt;/script&gt;"
    );
  });
});

describe("sanitizeForLog", () => {
  it("strips CR/LF", () => {
    expect(sanitizeForLog("hello\r\nINJECTED")).toBe("helloINJECTED");
  });
});