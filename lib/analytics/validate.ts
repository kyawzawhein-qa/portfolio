import {
  sanitizeHttpUrl,
  sanitizeLanguageTag,
  sanitizePath,
  sanitizeReferrerValue,
  sanitizeSessionKey,
  stripControlChars
} from "@/lib/security/sanitize";
import { isBeaconEvent, isCollectEvent } from "@/lib/analytics/events";

export type ValidatedCollect = {
  event: "pageview";
  path: string;
  sessionKey: string;
  pageUrl: string | null;
  referrer: string | null;
  language: string | null;
  isLanding: boolean;
};

export type ValidatedBeacon = {
  event: "page_duration";
  viewId: number;
  sessionKey: string;
  durationMs: number;
  isExit: boolean;
};

const COLLECT_KEYS = new Set(["event", "path", "sessionKey", "pageUrl", "referrer", "language", "isLanding"]);

export function parseCollectBody(body: unknown): { ok: true; data: ValidatedCollect } | { ok: false; reason: string } {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, reason: "invalid_body" };
  }
  const record = body as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (!COLLECT_KEYS.has(key)) {
      return { ok: false, reason: "unknown_field" };
    }
  }

  if (typeof record.event !== "string" || !isCollectEvent(record.event)) {
    return { ok: false, reason: "invalid_event" };
  }
  if (typeof record.path !== "string" || typeof record.sessionKey !== "string") {
    return { ok: false, reason: "missing_fields" };
  }

  const path = sanitizePath(stripControlChars(record.path));
  const sessionKey = sanitizeSessionKey(record.sessionKey);
  if (!path || !sessionKey) return { ok: false, reason: "invalid_field" };

  let pageUrl: string | null = null;
  if (record.pageUrl !== undefined) {
    if (typeof record.pageUrl !== "string") return { ok: false, reason: "invalid_field" };
    pageUrl = sanitizeHttpUrl(record.pageUrl);
    if (record.pageUrl && !pageUrl) return { ok: false, reason: "invalid_field" };
  }

  let referrer: string | null = null;
  if (record.referrer !== undefined) {
    if (typeof record.referrer !== "string") return { ok: false, reason: "invalid_field" };
    referrer = sanitizeReferrerValue(record.referrer);
    if (record.referrer && !referrer) return { ok: false, reason: "invalid_field" };
  }

  let language: string | null = null;
  if (record.language !== undefined) {
    if (typeof record.language !== "string") return { ok: false, reason: "invalid_field" };
    language = sanitizeLanguageTag(record.language);
    if (record.language && !language) return { ok: false, reason: "invalid_field" };
  }

  const isLanding = record.isLanding === true;

  return {
    ok: true,
    data: { event: "pageview", path, sessionKey, pageUrl, referrer, language, isLanding }
  };
}

const BEACON_KEYS = new Set(["event", "viewId", "sessionKey", "durationMs", "isExit"]);

export function parseBeaconBody(body: unknown): { ok: true; data: ValidatedBeacon } | { ok: false; reason: string } {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, reason: "invalid_body" };
  }
  const record = body as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (!BEACON_KEYS.has(key)) {
      return { ok: false, reason: "unknown_field" };
    }
  }

  if (typeof record.event !== "string" || !isBeaconEvent(record.event)) {
    return { ok: false, reason: "invalid_event" };
  }

  if (typeof record.viewId !== "number" || !Number.isInteger(record.viewId) || record.viewId < 1 || record.viewId > 2_147_483_647) {
    return { ok: false, reason: "invalid_field" };
  }
  if (typeof record.sessionKey !== "string") return { ok: false, reason: "missing_fields" };
  const sessionKey = sanitizeSessionKey(record.sessionKey);
  if (!sessionKey) return { ok: false, reason: "invalid_field" };

  if (typeof record.durationMs !== "number" || !Number.isFinite(record.durationMs)) {
    return { ok: false, reason: "invalid_field" };
  }

  const isExit = record.isExit === true;
  const durationMs = Math.min(Math.max(0, Math.round(record.durationMs)), 60 * 60 * 1000);

  return {
    ok: true,
    data: { event: "page_duration", viewId: record.viewId, sessionKey, durationMs, isExit }
  };
}

export function parseAdminDateQuery(value: string | null): string | null {
  if (!value) return null;
  const s = stripControlChars(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  return s;
}