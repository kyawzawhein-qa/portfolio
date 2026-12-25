import { createHash, randomUUID } from "crypto";
import { ENGAGEMENT_VISITOR_COOKIE } from "@/lib/blog-engagement/constants";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function getEngagementVisitorCookieName() {
  return ENGAGEMENT_VISITOR_COOKIE;
}

function dailySaltDate(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Privacy-friendly fallback when no first-party cookie yet (never stores raw IP). */
export function hashEngagementFallback(ip: string, userAgent: string | null, salt: string): string {
  const ua = (userAgent ?? "").slice(0, 512);
  const day = dailySaltDate();
  return createHash("sha256").update(`${ip}:${ua}:${day}:${salt}`, "utf8").digest("hex");
}

export function resolveVisitorId(
  cookieValue: string | undefined,
  ip: string | null,
  userAgent: string | null,
  salt: string
): { visitorId: string; shouldSetCookie: boolean } {
  if (cookieValue && UUID_RE.test(cookieValue)) {
    return { visitorId: cookieValue, shouldSetCookie: false };
  }
  const fallbackIp = ip ?? "unknown";
  return {
    visitorId: hashEngagementFallback(fallbackIp, userAgent, salt),
    shouldSetCookie: true
  };
}

export function newVisitorCookieValue(): string {
  return randomUUID();
}