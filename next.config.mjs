import { buildNextSecurityHeaderRoutes } from "./lib/security/next-headers.mjs";

/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    instrumentationHook: true
  },
<<<<<<< HEAD
=======
  headers: buildNextSecurityHeaderRoutes(),
>>>>>>> origin/qa
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "avatars.githubusercontent.com" }
    ]
  }
  // Blog upload cache headers are set by Caddy when serving /uploads/* directly (bypassing Next.js).
};

export default nextConfig;