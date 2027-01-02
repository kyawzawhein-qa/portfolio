import { stripControlChars } from "@/lib/security/sanitize";

/** Basic IPv4 / IPv6 character whitelist (not full validation). */
function isPlausibleIp(value: string): boolean {
  if (value.length > 45 || value.length < 3) return false;
  return /^[\da-fA-F:.]+$/.test(value);
}

function normalizeIp(value: string): string | null {
  const clean = stripControlChars(value.trim());
  if (!isPlausibleIp(clean)) return null;
  if (clean.startsWith("::ffff:")) return clean.slice("::ffff:".length);
  return clean;
}

function isLoopbackPeer(peer: string): boolean {
  const p = peer.toLowerCase();
  return p === "127.0.0.1" || p === "::1" || p === "localhost" || p.startsWith("127.");
}

/** Left-most XFF entry (client) when headers were appended by a trusted reverse proxy. */
function clientIpFromForwardedFor(forwarded: string): string | null {
  const first = forwarded.split(",")[0]?.trim();
  if (!first) return null;
  return normalizeIp(first);
}

export type AnalyticsIpOptions = {
  /** TCP peer of the HTTP connection to Node (loopback ⇒ trust proxy forwarding headers). */
  peerAddress?: string | null;
};

/**
 * Whether {@code X-Forwarded-For} / {@code X-Real-IP} may reflect the real client.
 * Caddy on localhost sets X-Forwarded-* together; never trust a bare XFF if Node were public.
 */
export function shouldTrustProxyForwardedHeaders(
  headers: Headers,
  peerAddress?: string | null
): boolean {
  if (peerAddress && isLoopbackPeer(peerAddress)) return true;
  const proto = headers.get("x-forwarded-proto");
  const host = headers.get("x-forwarded-host");
  return Boolean(proto && host);
}

/**
 * Client IP for analytics rate limits and visitor hashing.
 * Prefer Cloudflare {@code cf-connecting-ip}; then client IP from a trusted reverse proxy.
 */
export function getAnalyticsClientIp(headers: Headers, options: AnalyticsIpOptions = {}): string | null {
  const cf = headers.get("cf-connecting-ip")?.trim();
  if (cf) {
    const normalized = normalizeIp(cf);
    if (normalized) return normalized;
  }

  if (shouldTrustProxyForwardedHeaders(headers, options.peerAddress ?? null)) {
    const xff = headers.get("x-forwarded-for");
    if (xff) {
      const client = clientIpFromForwardedFor(xff);
      if (client) return client;
    }

    const realIp = headers.get("x-real-ip")?.trim();
    if (realIp) {
      const normalized = normalizeIp(realIp);
      if (normalized) return normalized;
    }
  }

  return null;
}