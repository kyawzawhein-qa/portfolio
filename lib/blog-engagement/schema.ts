import { isBlogReactionKey, type BlogReactionKey } from "@/lib/blog-engagement/constants";
import {
  BLOG_COMMENT_BODY_MAX,
  BLOG_COMMENT_MAX_LINKS,
  BLOG_COMMENT_NAME_MAX
} from "@/lib/blog-engagement/constants";

export const BLOG_SLUG_MAX = 120;
export const BLOG_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const CONTROL = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/;
const TAG_LIKE = /<[^>]*>/;

/** Display name: letters/numbers (unicode), space, and .,'_- — no newlines. */
const NAME_PATTERN = /^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} .,_-]{0,99}$/u;

/** Turnstile tokens are opaque; length-bound only (verified server-side). */
const TURNSTILE_MAX_LEN = 2048;
const DANGEROUS_URI = /(?:javascript|data|vbscript):/i;

function containsMarkup(value: string): boolean {
  return TAG_LIKE.test(value) || /[<>]/.test(value);
}

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

export function parsePostSlug(raw: string | undefined): ValidationResult<string> {
  const slug = (raw ?? "").trim().toLowerCase();
  if (!slug || slug.length > BLOG_SLUG_MAX) return { ok: false, error: "Invalid post." };
  if (!BLOG_SLUG_PATTERN.test(slug)) return { ok: false, error: "Invalid post." };
  return { ok: true, value: slug };
}

export function parseReactionKey(raw: unknown): ValidationResult<BlogReactionKey> {
  if (typeof raw !== "string") return { ok: false, error: "Invalid reaction." };
  const key = raw.trim();
  if (!isBlogReactionKey(key)) return { ok: false, error: "Invalid reaction." };
  return { ok: true, value: key };
}

export function parseCommentName(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string") return { ok: false, error: "Invalid name." };
  let name = raw.replace(/\r\n/g, "\n").split("\n")[0]?.trim() ?? "";
  if (containsMarkup(name) || CONTROL.test(name) || DANGEROUS_URI.test(name)) {
    return { ok: false, error: "Invalid name." };
  }
  if (/[;$`\\|'"]/.test(name) || /--/.test(name)) return { ok: false, error: "Invalid name." };
  name = name.slice(0, BLOG_COMMENT_NAME_MAX);
  if (!name || !NAME_PATTERN.test(name)) return { ok: false, error: "Invalid name." };
  return { ok: true, value: name };
}

export function parseCommentBody(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string") return { ok: false, error: "Invalid comment." };
  if (containsMarkup(raw) || CONTROL.test(raw) || DANGEROUS_URI.test(raw)) {
    return { ok: false, error: "Invalid comment." };
  }
  let body = raw.replace(/\r\n/g, "\n").trim();
  if (!body) return { ok: false, error: "Invalid comment." };
  if (body.length > BLOG_COMMENT_BODY_MAX) body = body.slice(0, BLOG_COMMENT_BODY_MAX);

  const linkCount = (body.match(/https?:\/\//gi) ?? []).length;
  if (linkCount > BLOG_COMMENT_MAX_LINKS) return { ok: false, error: "Too many links." };

  return { ok: true, value: body };
}

export function parseFormStartedAt(raw: unknown): ValidationResult<number> {
  if (typeof raw !== "number" || !Number.isFinite(raw)) {
    return { ok: false, error: "Invalid request." };
  }
  return { ok: true, value: Math.floor(raw) };
}

export function parseTurnstileToken(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string") return { ok: false, error: "Verification required." };
  const token = raw.trim();
  if (!token || token.length > TURNSTILE_MAX_LEN || /[\r\n\x00]/.test(token)) {
    return { ok: false, error: "Verification required." };
  }
  return { ok: true, value: token };
}

/** Honeypot must be empty; non-empty bot submissions are silently ignored upstream. */
export function parseHoneypot(raw: unknown): ValidationResult<string> {
  if (raw === undefined || raw === null || raw === "") return { ok: true, value: "" };
  if (typeof raw !== "string") return { ok: false, error: "Invalid request." };
  if (raw.length > 0) return { ok: false, error: "Invalid request." };
  return { ok: true, value: "" };
}

export const PUBLIC_COMMENT_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function parsePublicCommentId(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string") return { ok: false, error: "Invalid comment." };
  const id = raw.trim();
  if (!PUBLIC_COMMENT_ID_PATTERN.test(id)) return { ok: false, error: "Invalid comment." };
  return { ok: true, value: id };
}