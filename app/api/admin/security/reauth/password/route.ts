import { NextResponse } from "next/server";
import { assertValidMutationOrigin } from "@/lib/admin-csrf";
import { WEBAUTHN_REAUTH_COOKIE } from "@/lib/webauthn-config";
import { clientIpFromRequest, handleAdminRouteError, jsonError } from "@/lib/admin-api";
import { requireAdminApi } from "@/lib/requireAdmin";
import { verifyAdminPassword } from "@/lib/auth-credentials";
import { createReauthCookieValue, reauthCookieOptions } from "@/lib/admin-reauth";
import { writeAdminAuditLog } from "@/lib/admin-audit";

export async function POST(request: Request) {
  try {
    assertValidMutationOrigin(request);
    await requireAdminApi();
    const body = (await request.json()) as { password?: string };
    const password = (body.password || "").trim();
    if (!password) return jsonError("Password required", 400);

    const ok = await verifyAdminPassword(password);
    if (!ok) return jsonError("Invalid password", 401);

    await writeAdminAuditLog({
      action: "reauth_password",
      clientIp: clientIpFromRequest(request)
    });

    const res = NextResponse.json({ ok: true });
    res.cookies.set(WEBAUTHN_REAUTH_COOKIE, createReauthCookieValue(), reauthCookieOptions());
    return res;
  } catch (err) {
    return handleAdminRouteError(err);
  }
}