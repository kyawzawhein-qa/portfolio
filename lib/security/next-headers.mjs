/**
 * Non-CSP security headers for next.config (CSP is middleware-only — lib/security/csp.ts).
 */

const baseSecurityHeaders = [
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