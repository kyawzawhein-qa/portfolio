import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { buildContentSecurityPolicy } from "@/lib/security/csp";
import { CSRF_COOKIE, generateCsrfToken } from "@/lib/csrf-token";

function ga4Enabled(): boolean {
  return Boolean(process.env.GA4_MEASUREMENT_ID?.trim());
}

function applySecurityHeaders(response: NextResponse, nonce: string) {
  const ga4 = ga4Enabled();
  response.headers.set("Content-Security-Policy", buildContentSecurityPolicy(nonce, ga4));
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), interest-cohort=()"
  );
  if (process.env.NODE_ENV === "production") {
    response.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  response.headers.set("x-nonce", nonce);
  return response;
}

export async function middleware(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);

  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin")) {
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET
    });
    if (!token) {
      const login = new URL("/login", request.url);
      login.searchParams.set("callbackUrl", pathname);
      return applySecurityHeaders(NextResponse.redirect(login), nonce);
    }
  }

  const response = NextResponse.next({
    request: { headers: requestHeaders }
  });

  applySecurityHeaders(response, nonce);

  if (pathname.startsWith("/admin")) {
    const csrf = request.cookies.get(CSRF_COOKIE)?.value;
    if (!csrf || !/^[a-f0-9]{64}$/.test(csrf)) {
      response.cookies.set(CSRF_COOKIE, generateCsrfToken(), {
        httpOnly: false,
        sameSite: "strict",
        secure: process.env.NODE_ENV === "production",
        path: "/"
      });
    }
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|feed.xml).*)"]
};