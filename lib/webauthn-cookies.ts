import { cookies } from "next/headers";
import type { ResponseCookie } from "next/dist/compiled/@edge-runtime/cookies";
import { WEBAUTHN_BIND_COOKIE } from "@/lib/webauthn-config";

export function webAuthnBindCookieOptions(env: NodeJS.ProcessEnv = process.env): Partial<ResponseCookie> {
  const secure = env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 10
  };
}

export function getWebAuthnBindKeyFromCookies(): string | null {
  return cookies().get(WEBAUTHN_BIND_COOKIE)?.value ?? null;
}

export function setWebAuthnBindCookie(bindKey: string): Partial<ResponseCookie> {
  return {
    name: WEBAUTHN_BIND_COOKIE,
    value: bindKey,
    ...webAuthnBindCookieOptions()
  };
}