/**
 * Security headers for next.config.js — isolated module (PR A / analytics can extend via env).
 * No inline scripts: theme bootstrapping lives in /public/theme-init.js.
 */

function buildCsp() {
  const ga4 = process.env.NEXT_PUBLIC_GA4_ENABLED === "true";
  // Next.js emits small inline bootstrap scripts (no user/Ugc content). PR A may replace with nonces.
  const scriptParts = ["'self'", "'unsafe-inline'", "https://challenges.cloudflare.com"];
  const connectParts = ["'self'", "https://challenges.cloudflare.com"];
  if (ga4) {
    scriptParts.push("https://www.googletagmanager.com", "https://www.google-analytics.com");
    connectParts.push(
      "https://www.google-analytics.com",
      "https://region1.google-analytics.com",
      "https://www.googletagmanager.com"
    );
  }

  return [
    "default-src 'self'",
    `script-src ${scriptParts.join(" ")}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self'",
    `connect-src ${connectParts.join(" ")}`,
    "frame-src https://challenges.cloudflare.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests"
  ].join("; ");
}

const baseSecurityHeaders = [
  { key: "Content-Security-Policy", value: buildCsp() },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "X-Frame-Options", value: "DENY" }
];

if (process.env.NODE_ENV === "production") {
  baseSecurityHeaders.push({
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload"
  });
}

/** @returns {import('next').NextConfig['headers']} */
export function buildNextSecurityHeaderRoutes() {
  return async () => [
    {
      source: "/uploads/:path*",
      headers: [{ key: "X-Content-Type-Options", value: "nosniff" }]
    },
    {
      source: "/:path*",
      headers: baseSecurityHeaders
    }
  ];
}