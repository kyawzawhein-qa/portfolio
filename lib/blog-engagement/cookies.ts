import type { NextResponse } from "next/server";
import { getEngagementVisitorCookieName, newVisitorCookieValue } from "@/lib/blog-engagement/visitor";

export function attachEngagementVisitorCookie(
  response: NextResponse,
  shouldSetCookie: boolean,
  existingValid: boolean
): void {
  if (!shouldSetCookie || existingValid) return;
  response.cookies.set(getEngagementVisitorCookieName(), newVisitorCookieValue(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 400,
    path: "/"
  });
}