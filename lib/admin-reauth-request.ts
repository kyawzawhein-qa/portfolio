import { cookies } from "next/headers";
import { WEBAUTHN_REAUTH_COOKIE } from "@/lib/webauthn-config";
import { parseReauthCookieValue } from "@/lib/admin-reauth";
import { ForbiddenError } from "@/lib/requireAdmin";

export function assertFreshReauth(): void {
  const value = cookies().get(WEBAUTHN_REAUTH_COOKIE)?.value;
  if (!parseReauthCookieValue(value).valid) {
    throw new ForbiddenError("Recent sign-in required. Confirm your password or passkey.");
  }
}