import { NextResponse } from "next/server";
import { assertValidMutationOrigin } from "@/lib/admin-csrf";
import { WEBAUTHN_REAUTH_COOKIE } from "@/lib/webauthn-config";
import { handleAdminRouteError } from "@/lib/admin-api";
import { requireAdminApi } from "@/lib/requireAdmin";
import { getAdminReauthBindKeyFromRequest } from "@/lib/admin-session-bind";
import { createReauthCookieValue, reauthCookieOptions } from "@/lib/admin-reauth";

/** After sign-in, bind the re-auth cookie to the current JWT (jti/sub). */
export async function POST(request: Request) {
  try {
    assertValidMutationOrigin(request);
    await requireAdminApi();
    const bindKey = await getAdminReauthBindKeyFromRequest(request);
    if (!bindKey) {
      return NextResponse.json({ error: "No session" }, { status: 401 });
    }
    const res = NextResponse.json({ ok: true });
    res.cookies.set(WEBAUTHN_REAUTH_COOKIE, createReauthCookieValue(bindKey), reauthCookieOptions());
    return res;
  } catch (err) {
    return handleAdminRouteError(err);
  }
}