/**
 * Resolve the client IP behind Caddy (or another local reverse proxy).
 *
 * Trust model:
 * - Prefer `cf-connecting-ip` when present (Cloudflare → origin).
 * - Else use the **right-most** hop in `X-Forwarded-For` (the hop our reverse proxy appended),
 *   not the left-most (which clients can spoof when the proxy does not strip inbound XFF).
 * - Fall back to `X-Real-IP`.
 *
 * Assumes Node is only reachable from the local reverse proxy, not directly from the public internet.
 */
export function getClientIpFromHeaders(headerList: Headers): string | null {
  const cfConnecting = headerList.get("cf-connecting-ip")?.trim();
  if (cfConnecting) return cfConnecting;

  const forwarded = headerList.get("x-forwarded-for");
  if (forwarded) {
    const hops = forwarded
      .split(",")
      .map((hop) => hop.trim())
      .filter(Boolean);
    const proxyAppended = hops[hops.length - 1];
    if (proxyAppended) return proxyAppended;
  }

  const realIp = headerList.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return null;
}