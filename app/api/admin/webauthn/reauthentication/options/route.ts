import { NextResponse } from "next/server";
import { assertValidMutationOrigin } from "@/lib/admin-csrf";
import { attachBindCookieIfNew, resolveBindKeyFromCookies } from "@/lib/webauthn-bind";
import { isWebAuthnPasskeyEnabled } from "@/lib/webauthn-config";
import { createAuthenticationOptions } from "@/lib/webauthn-service";
import { handleAdminRouteError, jsonError } from "@/lib/admin-api";
import { requireAdminApi } from "@/lib/requireAdmin";

export async function POST(request: Request) {
  try {
    assertValidMutationOrigin(request);
    await requireAdminApi();
    if (!isWebAuthnPasskeyEnabled()) {
      return jsonError("Passkeys are not configured", 503);
    }
    const { bindKey, isNew } = resolveBindKeyFromCookies();
    const options = await createAuthenticationOptions(bindKey, "reauthentication");
    const res = NextResponse.json(options);
    return attachBindCookieIfNew(res, bindKey, isNew);
  } catch (err) {
    return handleAdminRouteError(err);
  }
}