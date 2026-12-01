import { isBlogUploadPublicPath } from "@/lib/blog-images/constants";

const MARKDOWN_IMAGE_RE = /!\[[^\]]*]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
const HTML_IMG_SRC_RE = /<img[^>]+src=["']([^"']+)["']/gi;

export function extractBlogImagePathsFromMarkdown(content: string): string[] {
  const paths = new Set<string>();
  let match: RegExpExecArray | null;

  const mdRegex = new RegExp(MARKDOWN_IMAGE_RE.source, "g");
  while ((match = mdRegex.exec(content)) !== null) {
    const raw = match[1];
    if (isBlogUploadPublicPath(raw)) paths.add(normalizePath(raw));
  }

  const htmlRegex = new RegExp(HTML_IMG_SRC_RE.source, "gi");
  while ((match = htmlRegex.exec(content)) !== null) {
    const raw = match[1];
    if (isBlogUploadPublicPath(raw)) paths.add(normalizePath(raw));
  }

  return [...paths];
}

function normalizePath(url: string): string {
  return url.split("?")[0].split("#")[0];
}

export type BlogPostImageRefs = {
  coverImage: string | null;
  coverImageAlt: string | null;
  content: string;
};

export function collectReferencesFromPost(post: BlogPostImageRefs): Set<string> {
  const refs = new Set<string>();
  if (post.coverImage && isBlogUploadPublicPath(post.coverImage)) {
    refs.add(normalizePath(post.coverImage));
  }
  for (const p of extractBlogImagePathsFromMarkdown(post.content)) {
    refs.add(p);
  }
  return refs;
}

export function collectReferencesFromPosts(posts: BlogPostImageRefs[]): Set<string> {
  const refs = new Set<string>();
  for (const post of posts) {
    for (const p of collectReferencesFromPost(post)) refs.add(p);
  }
  return refs;
}