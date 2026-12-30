import { NextResponse } from "next/server";
import { assertValidMutationOrigin } from "@/lib/admin-csrf";
import { resolveBindKeyFromCookies } from "@/lib/webauthn-bind";
import { isWebAuthnPasskeyEnabled, WEBAUTHN_REAUTH_COOKIE } from "@/lib/webauthn-config";
import { verifyAuthentication } from "@/lib/webauthn-service";
import { handleAdminRouteError, jsonError } from "@/lib/admin-api";
import { requireAdminApi } from "@/lib/requireAdmin";
import { createReauthCookieValue, reauthCookieOptions } from "@/lib/admin-reauth";

export async function POST(request: Request) {
  try {
    assertValidMutationOrigin(request);
    await requireAdminApi();
    if (!isWebAuthnPasskeyEnabled()) {
      return jsonError("Passkeys are not configured", 503);
    }

    const { bindKey } = resolveBindKeyFromCookies();
    const body = (await request.json()) as { credential?: unknown };
    if (!body.credential) return jsonError("Missing credential", 400);

    const verified = await verifyAuthentication(bindKey, body.credential, "reauthentication");
    if (!verified.ok) {
      return jsonError("Passkey verification failed", 401);
    }

    const res = NextResponse.json({ ok: true });
    res.cookies.set(WEBAUTHN_REAUTH_COOKIE, createReauthCookieValue(), reauthCookieOptions());
    return res;
  } catch (err) {
    return handleAdminRouteError(err);
  }
}