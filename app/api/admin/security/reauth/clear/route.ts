import { NextResponse } from "next/server";
import { assertValidMutationOrigin } from "@/lib/admin-csrf";
import { WEBAUTHN_REAUTH_COOKIE } from "@/lib/webauthn-config";
import { handleAdminRouteError } from "@/lib/admin-api";
import { reauthCookieOptions } from "@/lib/admin-reauth";

export async function POST(request: Request) {
  try {
    assertValidMutationOrigin(request);
    const res = NextResponse.json({ ok: true });
    const base = reauthCookieOptions();
    res.cookies.set(WEBAUTHN_REAUTH_COOKIE, "", { ...base, maxAge: 0 });
    return res;
  } catch (err) {
    return handleAdminRouteError(err);
  }
}