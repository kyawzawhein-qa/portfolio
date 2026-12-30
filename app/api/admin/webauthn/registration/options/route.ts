import { NextResponse } from "next/server";
import { assertValidMutationOrigin } from "@/lib/admin-csrf";
import { attachBindCookieIfNew, resolveBindKeyFromCookies } from "@/lib/webauthn-bind";
import { isWebAuthnPasskeyEnabled } from "@/lib/webauthn-config";
import { createRegistrationOptions } from "@/lib/webauthn-service";
import { handleAdminRouteError, jsonError } from "@/lib/admin-api";
import { requireAdminApi } from "@/lib/requireAdmin";
import { assertFreshReauth } from "@/lib/admin-reauth-request";

export async function POST(request: Request) {
  try {
    assertValidMutationOrigin(request);
    await requireAdminApi();
    await assertFreshReauth();
    if (!isWebAuthnPasskeyEnabled()) {
      return jsonError("Passkeys are not configured", 503);
    }
    const { bindKey, isNew } = resolveBindKeyFromCookies();
    const options = await createRegistrationOptions(bindKey);
    const res = NextResponse.json(options);
    return attachBindCookieIfNew(res, bindKey, isNew);
  } catch (err) {
    return handleAdminRouteError(err);
  }
}