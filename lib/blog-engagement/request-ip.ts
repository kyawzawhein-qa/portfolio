/** Client IP for engagement rate limits (prefers Cloudflare; does not use lib/client-ip.ts). */
export function getEngagementClientIp(headerList: Headers): string | null {
  const cf = headerList.get("cf-connecting-ip")?.trim();
  if (cf) return cf;

  const forwarded = headerList.get("x-forwarded-for");
  if (forwarded) {
    const firstHop = forwarded.split(",")[0]?.trim();
    if (firstHop) return firstHop;
  }

  const realIp = headerList.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return null;
}