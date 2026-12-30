import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import type { NextResponse } from "next/server";
import { ENGAGEMENT_CSRF_COOKIE } from "@/lib/security/csrf-constants";

export { ENGAGEMENT_CSRF_COOKIE, ENGAGEMENT_CSRF_HEADER } from "@/lib/security/csrf-constants";

export function createEngagementCsrfToken(): string {
  return randomBytes(32).toString("base64url");
}

export function attachEngagementCsrfCookie(response: NextResponse, token: string): void {
  response.cookies.set(ENGAGEMENT_CSRF_COOKIE, token, {
    httpOnly: false,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 2,
    path: "/"
  });
}

export function readEngagementCsrfFromCookie(cookieValue: string | undefined): string | null {
  if (!cookieValue) return null;
  const trimmed = cookieValue.trim();
  if (!/^[A-Za-z0-9_-]{32,128}$/.test(trimmed)) return null;
  return trimmed;
}

export function validateEngagementCsrf(cookieValue: string | undefined, headerValue: string | null): boolean {
  const cookieToken = readEngagementCsrfFromCookie(cookieValue);
  const headerToken = headerValue?.trim() ?? "";
  if (!cookieToken || !/^[A-Za-z0-9_-]{32,128}$/.test(headerToken)) return false;
  try {
    return timingSafeEqual(Buffer.from(cookieToken), Buffer.from(headerToken));
  } catch {
    return false;
  }
}

export function createAdminCsrfToken(subject: string): string {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) return "";
  return createHmac("sha256", secret).update(`admin-csrf:${subject}`, "utf8").digest("base64url");
}

export function verifyAdminCsrf(subject: string, token: string | null | undefined): boolean {
  if (!token?.trim()) return false;
  const expected = createAdminCsrfToken(subject);
  if (!expected) return false;
  try {
    return timingSafeEqual(Buffer.from(expected), Buffer.from(token.trim()));
  } catch {
    return false;
  }
}