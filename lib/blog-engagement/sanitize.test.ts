import { describe, expect, it } from "vitest";
import { sanitizeCommentBody, sanitizeCommentName, sanitizePlainText } from "@/lib/blog-engagement/sanitize";

describe("sanitizePlainText", () => {
  it("strips tags and trims length", () => {
    expect(sanitizePlainText("<b>hi</b> there", 50)).toBe("hi there");
    expect(sanitizePlainText("abcde", 3)).toBe("abc");
    expect(sanitizePlainText("<script>x</script>ok", 50)).toBe("xok");
  });
});

describe("comment sanitizers", () => {
  it("enforces name and body limits", () => {
    expect(sanitizeCommentName("  Ada  ")).toBe("Ada");
    expect(sanitizeCommentBody("nice post")).toBe("nice post");
    expect(sanitizeCommentBody("x".repeat(5000)).length).toBeLessThanOrEqual(4000);
  });
});