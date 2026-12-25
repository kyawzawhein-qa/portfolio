import { parsePostSlug } from "@/lib/blog-engagement/schema";

/** Canonical HTTPS post URL only — no open redirects or arbitrary query strings. */
export function buildCanonicalPostShareUrl(siteUrl: string, slug: string): string | null {
  const parsed = parsePostSlug(slug);
  if (!parsed.ok) return null;
  try {
    const base = new URL(siteUrl.includes("://") ? siteUrl : `https://${siteUrl}`);
    if (base.protocol !== "http:" && base.protocol !== "https:") return null;
    base.pathname = `/blog/${parsed.value}`;
    base.search = "";
    base.hash = "";
    return base.toString();
  } catch {
    return null;
  }
}