export function buildContentSecurityPolicy(nonce: string, ga4Enabled: boolean): string {
  const gaScript = ga4Enabled ? " https://www.googletagmanager.com https://www.google-analytics.com" : "";
  const gaConnect = ga4Enabled ? " https://www.google-analytics.com https://region1.google-analytics.com" : "";
  const gaImg = ga4Enabled ? " https://www.google-analytics.com" : "";

  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'${gaScript}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:" + gaImg,
    "font-src 'self'",
    `connect-src 'self'${gaConnect}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'"
  ];
  return directives.join("; ");
}