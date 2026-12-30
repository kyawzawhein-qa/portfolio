import { cookies } from "next/headers";
import { WEBAUTHN_REAUTH_COOKIE } from "@/lib/webauthn-config";
import { parseReauthCookieValue } from "@/lib/admin-reauth";
import { getAdminReauthBindKeyFromServerCookies } from "@/lib/admin-session-bind";
import { ForbiddenError } from "@/lib/requireAdmin";

export async function assertFreshReauth(): Promise<void> {
  const bindKey = await getAdminReauthBindKeyFromServerCookies();
  const value = cookies().get(WEBAUTHN_REAUTH_COOKIE)?.value;
  if (!bindKey || !parseReauthCookieValue(value, bindKey).valid) {
    throw new ForbiddenError("Recent sign-in required. Confirm your password or passkey.");
  }
}