import { sanitizeReferrerValue, sanitizeUtmValue, stripControlChars } from "@/lib/security/sanitize";

export type UtmParams = {
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmTerm: string | null;
  utmContent: string | null;
};

export function sanitizeReferrer(referrer: string | null | undefined): string | null {
  return sanitizeReferrerValue(referrer);
}

export function parseUtmFromSearch(search: string): UtmParams {
  const params = new URLSearchParams(search.startsWith("?") ? search : `?${search}`);
  const pick = (key: string) => sanitizeUtmValue(params.get(key) ?? undefined);
  return {
    utmSource: pick("utm_source"),
    utmMedium: pick("utm_medium"),
    utmCampaign: pick("utm_campaign"),
    utmTerm: pick("utm_term"),
    utmContent: pick("utm_content")
  };
}

export function parseUtmFromUrl(pageUrl: string): UtmParams {
  try {
    return parseUtmFromSearch(new URL(pageUrl).search);
  } catch {
    return {
      utmSource: null,
      utmMedium: null,
      utmCampaign: null,
      utmTerm: null,
      utmContent: null
    };
  }
}

export function blogSlugFromPath(path: string): string | null {
  const match = /^\/blog\/([\w-]+)\/?$/.exec(path);
  if (!match?.[1]) return null;
  const slug = stripControlChars(match[1]).slice(0, 200);
  return /^[\w-]+$/.test(slug) ? slug : null;
}