import { describe, expect, it } from "vitest";
import {
  collectReferencesFromPost,
  extractBlogImagePathsFromMarkdown
} from "@/lib/blog-images/references";
import { diffUnreferencedImagePaths } from "@/lib/blog-images/orphans";

describe("blog image references", () => {
  it("extracts markdown image paths under /uploads/blog", () => {
    const paths = extractBlogImagePathsFromMarkdown(
      "Hello ![diagram](/uploads/blog/abc123.webp) and ![x](/other.png)"
    );
    expect(paths).toEqual(["/uploads/blog/abc123.webp"]);
  });

  it("collects cover and inline paths", () => {
    const refs = collectReferencesFromPost({
      coverImage: "/uploads/blog/cover.webp",
      coverImageAlt: "cover",
      content: "![inline](/uploads/blog/inline.webp)"
    });
    expect([...refs].sort()).toEqual(["/uploads/blog/cover.webp", "/uploads/blog/inline.webp"]);
  });

  it("diffs removed inline and cover images", () => {
    const dropped = diffUnreferencedImagePaths(
      "![a](/uploads/blog/a.webp)",
      "",
      "/uploads/blog/cover.webp",
      null
    );
    expect(dropped.sort()).toEqual(["/uploads/blog/a.webp", "/uploads/blog/cover.webp"]);
  });
});