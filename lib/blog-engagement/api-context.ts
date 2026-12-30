import { cookies, headers } from "next/headers";
import { parsePostSlug } from "@/lib/blog-engagement/schema";
import { getEngagementVisitorCookieName, resolveVisitorId } from "@/lib/blog-engagement/visitor";
import { isPublishedPostSlug } from "@/lib/blog-engagement/post-guard";
import { getEngagementClientIp } from "@/lib/blog-engagement/request-ip";

export function engagementSalt(): string | null {
  return process.env.ENGAGEMENT_HASH_SALT?.trim() || process.env.VISITOR_HASH_SALT?.trim() || null;
}

export type EngagementContext =
  | { ok: false; status: number; error: string }
  | {
      ok: true;
      postSlug: string;
      visitorId: string;
      shouldSetVisitorCookie: boolean;
      hadVisitorCookie: boolean;
      ip: string | null;
      userAgent: string | null;
      ipRateKey: string;
    };

export async function buildEngagementContext(rawSlug: string | undefined): Promise<EngagementContext> {
  const slugParsed = parsePostSlug(rawSlug);
  if (!slugParsed.ok) return { ok: false, status: 404, error: "Not found." };

  const exists = await isPublishedPostSlug(slugParsed.value);
  if (!exists) return { ok: false, status: 404, error: "Not found." };

  const salt = engagementSalt();
  if (!salt) return { ok: false, status: 503, error: "Engagement is not configured." };

  const headerList = headers();
  const ip = getEngagementClientIp(headerList);
  const userAgent = headerList.get("user-agent");
  const cookieStore = cookies();
  const cookieValue = cookieStore.get(getEngagementVisitorCookieName())?.value;
  const { visitorId, shouldSetCookie } = resolveVisitorId(cookieValue, ip, userAgent, salt);

  const { hashEngagementFallback } = await import("@/lib/blog-engagement/visitor");
  const ipRateKey = hashEngagementFallback(ip ?? "unknown", userAgent, salt);

  return {
    ok: true,
    postSlug: slugParsed.value,
    visitorId,
    shouldSetVisitorCookie: shouldSetCookie,
    hadVisitorCookie: Boolean(cookieValue),
    ip,
    userAgent,
    ipRateKey
  };
}