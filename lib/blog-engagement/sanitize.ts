import { BLOG_COMMENT_BODY_MAX, BLOG_COMMENT_NAME_MAX } from "@/lib/blog-engagement/constants";

const CONTROL_CHARS = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g;
const TAG_LIKE = /<[^>]*>/g;

/** Strip tags/control chars and enforce length — safe for plain-text display. */
export function sanitizePlainText(input: string, maxLength: number): string {
  return input
    .replace(TAG_LIKE, "")
    .replace(CONTROL_CHARS, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

export function sanitizeCommentName(name: string): string {
  return sanitizePlainText(name, BLOG_COMMENT_NAME_MAX);
}

export function sanitizeCommentBody(body: string): string {
  return sanitizePlainText(body, BLOG_COMMENT_BODY_MAX);
}