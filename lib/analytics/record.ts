import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { isLikelyBot } from "@/lib/bot-detect";
import { getAnalyticsClientIp } from "@/lib/analytics/request-ip";
import { prisma } from "@/lib/prisma";
import {
  dailyVisitorHash,
  dailyVisitorHashFromUserAgent,
  hashSessionKey,
  utcDayString
} from "@/lib/analytics/hash";
import type { AnalyticsIpOptions } from "@/lib/analytics/request-ip";
import { geoFromHeaders } from "@/lib/analytics/geo";
import { parseUserAgent } from "@/lib/analytics/ua-parse";
import { blogSlugFromPath, parseUtmFromUrl } from "@/lib/analytics/referrer";
import { headersIndicateNoTrack } from "@/lib/analytics/privacy";
import type { ValidatedBeacon, ValidatedCollect } from "@/lib/analytics/validate";
import { sanitizeLanguageTag, sanitizeUserAgent } from "@/lib/security/sanitize";

export type CollectResult =
  | { ok: true; viewId: number }
  | { ok: false; reason: string };

export async function isAdminRequest(headers: Headers): Promise<boolean> {
  const session = await getServerSession(authOptions);
  return session?.user?.role === "admin";
}

export async function recordPageview(
  headers: Headers,
  payload: ValidatedCollect,
  ipOptions: AnalyticsIpOptions = {}
): Promise<CollectResult> {
  if (headersIndicateNoTrack(headers)) {
    return { ok: false, reason: "dnt" };
  }

  const uaRaw = sanitizeUserAgent(headers.get("user-agent"));
  if (!uaRaw || isLikelyBot(uaRaw)) {
    return { ok: false, reason: "bot" };
  }

  if (await isAdminRequest(headers)) {
    return { ok: false, reason: "admin" };
  }

  const salt = process.env.VISITOR_HASH_SALT;
  if (!salt) {
    return { ok: false, reason: "missing_salt" };
  }

  const path = payload.path;
  if (path.startsWith("/admin") || path.startsWith("/api")) {
    return { ok: false, reason: "excluded_path" };
  }

  const day = utcDayString();
  const ip = getAnalyticsClientIp(headers, ipOptions);
  const visitorHash = ip
    ? dailyVisitorHash(ip, salt, day)
    : dailyVisitorHashFromUserAgent(uaRaw, salt, day);
  const sessionKey = hashSessionKey(payload.sessionKey, salt);
  const geo = geoFromHeaders(headers);
  const ua = parseUserAgent(uaRaw);
  const utm = payload.pageUrl ? parseUtmFromUrl(payload.pageUrl) : { utmSource: null, utmMedium: null, utmCampaign: null, utmTerm: null, utmContent: null };
  const postSlug = blogSlugFromPath(path);
  const language =
    payload.language ?? sanitizeLanguageTag(headers.get("accept-language")?.split(",")[0]?.trim() ?? null);

  try {
    const row = await prisma.analyticsPageview.create({
      data: {
        day,
        visitorHash,
        sessionKey,
        path,
        postSlug,
        referrer: payload.referrer,
        ...utm,
        country: geo.country,
        region: geo.region,
        city: geo.city,
        deviceType: ua.deviceType,
        osName: ua.osName,
        browserName: ua.browserName,
        language,
        isLanding: payload.isLanding
      }
    });
    return { ok: true, viewId: row.id };
  } catch {
    return { ok: false, reason: "error" };
  }
}

export async function updatePageviewDuration(
  headers: Headers,
  payload: ValidatedBeacon
): Promise<{ ok: boolean; reason?: string }> {
  const uaRaw = sanitizeUserAgent(headers.get("user-agent"));
  if (headersIndicateNoTrack(headers) || !uaRaw || isLikelyBot(uaRaw)) {
    return { ok: false, reason: "dnt_or_bot" };
  }
  if (await isAdminRequest(headers)) {
    return { ok: false, reason: "admin" };
  }

  const salt = process.env.VISITOR_HASH_SALT;
  if (!salt) return { ok: false, reason: "missing_salt" };

  const sessionKey = hashSessionKey(payload.sessionKey, salt);

  try {
    const row = await prisma.analyticsPageview.findUnique({
      where: { id: payload.viewId },
      select: { id: true, sessionKey: true, day: true }
    });
    if (!row || row.sessionKey !== sessionKey || row.day !== utcDayString()) {
      return { ok: false, reason: "forbidden" };
    }

    await prisma.analyticsPageview.update({
      where: { id: payload.viewId },
      data: {
        durationMs: payload.durationMs,
        isExit: payload.isExit || undefined
      }
    });
    return { ok: true };
  } catch {
    return { ok: false, reason: "error" };
  }
}