/** Remove CR/LF and other C0 control chars (keep tab for rare cases; strip all for storage). */
export function stripControlChars(input: string): string {
  return input.replace(/[\0-\x1F\x7F]/g, "");
}

export function sanitizeForLog(input: string): string {
  return stripControlChars(input).slice(0, 500);
}

const SAFE_TEXT = /^[\p{L}\p{N}\p{M}\s.,'_/+:@?&=%#\-|()[\]*!~]*$/u;

export function isSafeText(input: string, maxLen: number): boolean {
  if (input.length > maxLen) return false;
  return SAFE_TEXT.test(input);
}

/** ASCII path segment chars only; must start with /. */
export function sanitizePath(input: string, maxLen = 500): string | null {
  const stripped = stripControlChars(input.trim());
  if (!stripped.startsWith("/") || stripped.length > maxLen) return null;
  if (!/^\/[\w\-./%]*$/.test(stripped.split("?")[0]?.split("#")[0] ?? "")) return null;
  const path = stripped.split("?")[0]?.split("#")[0] ?? "";
  if (path.includes("..")) return null;
  return path;
}

export function sanitizeSessionKey(input: string): string | null {
  const s = stripControlChars(input.trim());
  if (s.length < 8 || s.length > 64) return null;
  if (!/^[a-zA-Z0-9_-]+$/.test(s)) return null;
  return s;
}

export function sanitizeLanguageTag(input: string | null | undefined): string | null {
  if (!input) return null;
  const s = stripControlChars(input.trim()).slice(0, 32);
  if (!/^[a-zA-Z]{1,8}(-[a-zA-Z0-9]{1,8})*$/.test(s)) return null;
  return s;
}

export function sanitizeGeoCountry(input: string | null): string | null {
  if (!input) return null;
  const s = stripControlChars(input.trim()).slice(0, 8);
  if (!/^[A-Z]{2}$/.test(s)) return null;
  if (s === "XX" || s === "T1") return null;
  return s;
}

export function sanitizeGeoRegion(input: string | null): string | null {
  if (!input) return null;
  const s = stripControlChars(input.trim()).slice(0, 120);
  if (!isSafeText(s, 120)) return null;
  return s;
}

export function sanitizeGeoCity(input: string | null): string | null {
  return sanitizeGeoRegion(input);
}

export function sanitizeReferrerValue(input: string | null | undefined): string | null {
  if (!input?.trim()) return null;
  const s = stripControlChars(input.trim()).slice(0, 512);
  try {
    const url = new URL(s);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    const out = `${url.origin}${url.pathname}`;
    return isSafeText(out, 512) ? out.slice(0, 512) : null;
  } catch {
    if (!isSafeText(s, 512)) return null;
    return s;
  }
}

export function sanitizeUtmValue(input: string | null | undefined): string | null {
  if (!input) return null;
  const s = stripControlChars(input.trim()).slice(0, 120);
  if (!/^[a-zA-Z0-9_\-+. %]+$/.test(s)) return null;
  return s;
}

export function sanitizeUserAgent(input: string | null): string | null {
  if (!input) return null;
  const s = stripControlChars(input).slice(0, 512);
  if (s.length < 2) return null;
  return s;
}

export function sanitizeHttpUrl(input: string | null | undefined): string | null {
  if (!input?.trim()) return null;
  const s = stripControlChars(input.trim()).slice(0, 2048);
  try {
    const url = new URL(s);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.toString().slice(0, 2048);
  } catch {
    return null;
  }
}

export function escapeHtmlText(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}