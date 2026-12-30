import { cookies } from "next/headers";
import { WEBAUTHN_BIND_COOKIE } from "@/lib/webauthn-config";
import { newWebAuthnBindKey } from "@/lib/webauthn-challenge";
import { webAuthnBindCookieOptions } from "@/lib/webauthn-cookies";
import { NextResponse } from "next/server";

export function resolveBindKeyFromCookies(): {
  bindKey: string;
  isNew: boolean;
} {
  const cookie = cookies().get(WEBAUTHN_BIND_COOKIE)?.value;
  if (cookie && cookie.length >= 16) {
    return { bindKey: cookie, isNew: false };
  }
  return { bindKey: newWebAuthnBindKey(), isNew: true };
}

export function attachBindCookieIfNew(response: NextResponse, bindKey: string, isNew: boolean) {
  if (!isNew) return response;
  response.cookies.set(WEBAUTHN_BIND_COOKIE, bindKey, webAuthnBindCookieOptions());
  return response;
}