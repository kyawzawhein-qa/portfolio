import { cookies, headers } from "next/headers";
import { generateCsrfToken, CSRF_COOKIE } from "@/lib/csrf-token";

export const CSRF_HEADER = "x-csrf-token";

export { generateCsrfToken, CSRF_COOKIE };

export function readCsrfCookie(): string | undefined {
  return cookies().get(CSRF_COOKIE)?.value;
}

/** Ensures a CSRF cookie exists; returns token for client embedding. */
export function ensureCsrfCookie(): string {
  const existing = readCsrfCookie();
  if (existing && /^[a-f0-9]{64}$/.test(existing)) return existing;
  return generateCsrfToken();
}

function allowedOrigins(): string[] {
  const base = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_SITE_URL || "";
  const origins = new Set<string>();
  if (base) {
    try {
      origins.add(new URL(base).origin);
    } catch {
      /* ignore */
    }
  }
  if (process.env.NODE_ENV !== "production") {
    origins.add("http://127.0.0.1:3100");
    origins.add("http://localhost:3000");
    origins.add("http://127.0.0.1:3000");
  }
  return [...origins];
}

function originMatches(requestOrigin: string | null, referer: string | null): boolean {
  const allowed = allowedOrigins();
  if (requestOrigin && allowed.includes(requestOrigin)) return true;
  if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      if (allowed.includes(refOrigin)) return true;
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * Validates double-submit CSRF token + same-origin for admin mutations.
 */
export function assertAdminMutationCsrf(): void {
  const h = headers();
  const origin = h.get("origin");
  const referer = h.get("referer");

  if (!originMatches(origin, referer)) {
    throw new Error("CSRF: invalid origin");
  }

  const cookieToken = readCsrfCookie();
  const headerToken = h.get(CSRF_HEADER) ?? h.get("x-csrf-token");
  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    throw new Error("CSRF: token mismatch");
  }
  if (!/^[a-f0-9]{64}$/.test(cookieToken)) {
    throw new Error("CSRF: invalid token");
  }
}