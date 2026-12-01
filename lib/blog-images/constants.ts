import path from "path";

export const BLOG_UPLOAD_SUBDIR = "blog";
export const BLOG_UPLOAD_PUBLIC_PREFIX = `/uploads/${BLOG_UPLOAD_SUBDIR}`;

export const MAX_INPUT_BYTES = 5 * 1024 * 1024;
export const TARGET_OUTPUT_BYTES = 200 * 1024;
export const MAX_OUTPUT_WIDTH = 1600;
export const MIN_WEBP_QUALITY = 60;
export const START_WEBP_QUALITY = 82;

const DEFAULT_QUOTA_MB = 500;

export function getBlogUploadDir(): string {
  return path.join(process.cwd(), "public", "uploads", BLOG_UPLOAD_SUBDIR);
}

export function getBlogUploadQuotaBytes(): number {
  const raw = process.env.BLOG_UPLOAD_QUOTA_MB;
  const mb = raw ? Number(raw) : DEFAULT_QUOTA_MB;
  if (!Number.isFinite(mb) || mb <= 0) return DEFAULT_QUOTA_MB * 1024 * 1024;
  return Math.floor(mb * 1024 * 1024);
}

export function isBlogUploadPublicPath(url: string): boolean {
  const normalized = url.split("?")[0].split("#")[0];
  return normalized.startsWith(`${BLOG_UPLOAD_PUBLIC_PREFIX}/`) && !normalized.includes("..");
}