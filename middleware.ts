import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { buildContentSecurityPolicy } from "@/lib/security/csp";
import { CSRF_COOKIE, generateCsrfToken } from "@/lib/csrf-token";

function ga4Enabled(): boolean {
  return Boolean(process.env.GA4_MEASUREMENT_ID?.trim());
}

function newCspNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Buffer.from(bytes).toString("base64");
}

function applyCsp(requestHeaders: Headers, response: NextResponse, nonce: string) {
  const csp = buildContentSecurityPolicy(nonce, ga4Enabled());
  requestHeaders.set("x-nonce", nonce);
  // Next.js App Router reads CSP on the *request* to stamp nonces on its inline scripts (production).
  requestHeaders.set("Content-Security-Policy", csp);
  response.headers.set("Content-Security-Policy", csp);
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
  return response;
}

export async function middleware(request: NextRequest) {
  const nonce = newCspNonce();
  const requestHeaders = new Headers(request.headers);
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin")) {
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET
    });
    if (!token) {
      const login = new URL("/login", request.url);
      login.searchParams.set("callbackUrl", pathname);
      const redirect = NextResponse.redirect(login);
      return applyCsp(new Headers(request.headers), redirect, nonce);
    }
  }

  const response = NextResponse.next({
    request: { headers: requestHeaders }
  });

  applyCsp(requestHeaders, response, nonce);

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