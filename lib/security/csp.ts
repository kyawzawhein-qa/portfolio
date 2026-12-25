/**
 * Single CSP source for the app (middleware). When PR B merges, remove duplicate CSP from `next.config` headers.
 * Includes Cloudflare Turnstile (comment form) frame/script/connect targets so both PRs can land safely.
 */
export function buildContentSecurityPolicy(nonce: string, ga4Enabled: boolean): string {
  const turnstile = " https://challenges.cloudflare.com";
  const gaScript = ga4Enabled ? " https://www.googletagmanager.com https://www.google-analytics.com" : "";
  const gaConnect = ga4Enabled
    ? " https://www.google-analytics.com https://region1.google-analytics.com https://www.googletagmanager.com"
    : "";
  const gaImg = ga4Enabled ? " https://www.google-analytics.com" : "";

  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'${turnstile}${gaScript}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:" + gaImg,
    "font-src 'self'",
    `connect-src 'self'${turnstile}${gaConnect}`,
    `frame-src 'self'${turnstile}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'"
  ];
  return directives.join("; ");
}