import { NextResponse } from "next/server";
import { assertValidMutationOrigin } from "@/lib/admin-csrf";
import { resolveBindKeyFromCookies } from "@/lib/webauthn-bind";
import { isWebAuthnPasskeyEnabled, WEBAUTHN_REAUTH_COOKIE } from "@/lib/webauthn-config";
import { verifyAuthentication } from "@/lib/webauthn-service";
import { handleAdminRouteError, jsonError } from "@/lib/admin-api";
import { requireAdminApi } from "@/lib/requireAdmin";
import { createReauthCookieValue, reauthCookieOptions } from "@/lib/admin-reauth";
import { getAdminReauthBindKeyFromRequest } from "@/lib/admin-session-bind";
import { readAdminJsonBody } from "@/lib/admin-json-body";

export async function POST(request: Request) {
  try {
    assertValidMutationOrigin(request);
    await requireAdminApi();
    if (!isWebAuthnPasskeyEnabled()) {
      return jsonError("Passkeys are not configured", 503);
    }

    const { bindKey } = resolveBindKeyFromCookies();
    const body = await readAdminJsonBody<{ credential?: unknown }>(request);
    if (!body.credential) return jsonError("Missing credential", 400);

    const verified = await verifyAuthentication(bindKey, body.credential, "reauthentication");
    if (!verified.ok) {
      return jsonError("Passkey verification failed", 401);
    }

    const sessionBind = await getAdminReauthBindKeyFromRequest(request);
    if (!sessionBind) return jsonError("No session", 401);

    const res = NextResponse.json({ ok: true });
    res.cookies.set(WEBAUTHN_REAUTH_COOKIE, createReauthCookieValue(sessionBind), reauthCookieOptions());
    return res;
  } catch (err) {
    return handleAdminRouteError(err);
  }
}