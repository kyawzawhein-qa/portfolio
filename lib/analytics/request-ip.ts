import { stripControlChars } from "@/lib/security/sanitize";

/** Basic IPv4 / IPv6 character whitelist (not full validation). */
function isPlausibleIp(value: string): boolean {
  if (value.length > 45 || value.length < 3) return false;
  return /^[\da-fA-F:.]+$/.test(value);
}

/**
 * Client IP for analytics rate limits and visitor hashing.
 * Prefer Cloudflare {@code cf-connecting-ip}; do not use {@code lib/client-ip.ts} (hardened in PR C).
 * The Node listener must only be reachable via Caddy/Cloudflare so these headers cannot be forged.
 */
export function getAnalyticsClientIp(headers: Headers): string | null {
  const cf = headers.get("cf-connecting-ip")?.trim();
  if (cf) {
    const clean = stripControlChars(cf);
    if (isPlausibleIp(clean)) return clean;
  }

  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) {
    const clean = stripControlChars(realIp);
    if (isPlausibleIp(clean)) return clean;
  }

  // TODO(PR-C): use shared proxy-aware IP resolution once lib/client-ip.ts is hardened.
  // Until then: bind Node to localhost and terminate TLS/proxy only via Caddy/Cloudflare so clients cannot forge cf-* headers.
  return null;
}