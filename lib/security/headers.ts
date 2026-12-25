import type { NextResponse } from "next/server";

/**
 * Central security headers + CSP for middleware.
 * PR A (/admin/analytics) can import and extend via mergeSecurityHeaders() if needed.
 */

export function generateCspNonce(): string {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export type SecurityHeaderOptions = {
  nonce: string;
  /** Set HSTS (production deployments behind HTTPS only). */
  hsts?: boolean;
};

export function buildContentSecurityPolicy({ nonce }: SecurityHeaderOptions): string {
  const scriptSrc = [`'self'`, `'nonce-${nonce}'`, "https://challenges.cloudflare.com"].join(" ");
  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self'",
    "connect-src 'self' https://challenges.cloudflare.com",
    "frame-src https://challenges.cloudflare.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests"
  ].join("; ");
}

export function buildSecurityHeaders(options: SecurityHeaderOptions): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Security-Policy": buildContentSecurityPolicy(options),
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
    "X-Frame-Options": "DENY"
  };

  if (options.hsts) {
    headers["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains; preload";
  }

  return headers;
}

export function applySecurityHeaders(response: NextResponse, options: SecurityHeaderOptions): void {
  const headers = buildSecurityHeaders(options);
  for (const [key, value] of Object.entries(headers)) {
    response.headers.set(key, value);
  }
}

/** Optional merge hook for sibling PRs adjusting CSP without duplicating the module. */
export function mergeSecurityHeaders(
  base: Record<string, string>,
  overrides: Partial<Record<string, string>>
): Record<string, string> {
  const merged: Record<string, string> = { ...base };
  for (const [key, value] of Object.entries(overrides)) {
    if (value !== undefined) merged[key] = value;
  }
  return merged;
}