import { NextResponse } from "next/server";
import { assertValidMutationOrigin } from "@/lib/admin-csrf";
import { attachBindCookieIfNew, resolveBindKeyFromCookies } from "@/lib/webauthn-bind";
import { isWebAuthnPasskeyEnabled } from "@/lib/webauthn-config";
import { createAuthenticationOptions } from "@/lib/webauthn-service";
import { clientIpFromRequest, handleAdminRouteError, jsonError } from "@/lib/admin-api";
import { rateLimitWebAuthnAuthenticationOptions } from "@/lib/webauthn-auth-options-rate-limit";

export async function POST(request: Request) {
  try {
    assertValidMutationOrigin(request);
    const limited = await rateLimitWebAuthnAuthenticationOptions(clientIpFromRequest(request));
    if (!limited.ok) {
      return jsonError("Too many requests. Try again later.", 429);
    }
    if (!isWebAuthnPasskeyEnabled()) {
      return jsonError("Passkey login is not configured", 503);
    }
    const { bindKey, isNew } = resolveBindKeyFromCookies();
    const options = await createAuthenticationOptions(bindKey);
    const res = NextResponse.json(options);
    return attachBindCookieIfNew(res, bindKey, isNew);
  } catch (err) {
    return handleAdminRouteError(err);
  }
}