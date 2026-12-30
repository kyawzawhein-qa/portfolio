import { NextResponse } from "next/server";
import { assertValidMutationOrigin } from "@/lib/admin-csrf";
import { attachBindCookieIfNew, resolveBindKeyFromCookies } from "@/lib/webauthn-bind";
import { isWebAuthnPasskeyEnabled } from "@/lib/webauthn-config";
import { createAuthenticationOptions } from "@/lib/webauthn-service";
import { handleAdminRouteError, jsonError } from "@/lib/admin-api";

export async function POST(request: Request) {
  try {
    assertValidMutationOrigin(request);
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