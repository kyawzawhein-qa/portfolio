import { describe, expect, it } from "vitest";
import { scanBlogImageOrphans } from "@/lib/blog-images/orphans";

describe("scanBlogImageOrphans", () => {
  it("flags files not referenced by any post", async () => {
    const result = await scanBlogImageOrphans([
      {
        coverImage: "/uploads/blog/aaaabbbbccccddddeeee.webp",
        coverImageAlt: null,
        content: ""
      }
    ]);
    expect(result.referenced).toEqual(["/uploads/blog/aaaabbbbccccddddeeee.webp"]);
    expect(result.orphans.every((p) => !result.referenced.includes(p))).toBe(true);
  });
});