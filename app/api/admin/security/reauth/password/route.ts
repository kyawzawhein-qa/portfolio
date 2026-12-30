import { NextResponse } from "next/server";
import { assertValidMutationOrigin } from "@/lib/admin-csrf";
import { WEBAUTHN_REAUTH_COOKIE } from "@/lib/webauthn-config";
import { clientIpFromRequest, handleAdminRouteError, jsonError } from "@/lib/admin-api";
import { requireAdminApi } from "@/lib/requireAdmin";
import { verifyAdminPassword } from "@/lib/auth-credentials";
import { createReauthCookieValue, reauthCookieOptions } from "@/lib/admin-reauth";
import { auditBreakGlassPasswordLoginIfNeeded } from "@/lib/admin-break-glass-audit";
import { writeAdminAuditLog } from "@/lib/admin-audit";
import { getAdminReauthBindKeyFromRequest } from "@/lib/admin-session-bind";
import { readAdminJsonBody } from "@/lib/admin-json-body";
import { isPasswordLoginAllowed } from "@/lib/admin-security-settings";
import {
  checkAdminLoginAllowed,
  clearAdminLoginFailures,
  recordAdminLoginFailure
} from "@/lib/admin-login-throttle";
import { getNextAuthSecretOrThrow } from "@/lib/auth-secrets";

function throttlePepper(): string {
  try {
    return getNextAuthSecretOrThrow();
  } catch {
    return "admin-login-throttle-disabled";
  }
}

export async function POST(request: Request) {
  try {
    assertValidMutationOrigin(request);
    await requireAdminApi();

    if (!(await isPasswordLoginAllowed())) {
      return jsonError("Password sign-in is disabled", 403);
    }

    const ip = clientIpFromRequest(request);
    const throttle = await checkAdminLoginAllowed(ip, throttlePepper());
    if (!throttle.allowed) {
      return jsonError("Too many attempts. Try again later.", 429);
    }

    const body = await readAdminJsonBody<{ password?: string }>(request);
    const password = (body.password || "").trim();
    if (!password) return jsonError("Password required", 400);

    const ok = await verifyAdminPassword(password);
    if (!ok) {
      await recordAdminLoginFailure(ip, throttlePepper());
      return jsonError("Invalid password", 401);
    }

    await auditBreakGlassPasswordLoginIfNeeded(ip);

    await clearAdminLoginFailures(ip, throttlePepper());

    const bindKey = await getAdminReauthBindKeyFromRequest(request);
    if (!bindKey) return jsonError("No session", 401);

    await writeAdminAuditLog({
      action: "reauth_password",
      clientIp: ip
    });

    const res = NextResponse.json({ ok: true });
    res.cookies.set(WEBAUTHN_REAUTH_COOKIE, createReauthCookieValue(bindKey), reauthCookieOptions());
    return res;
  } catch (err) {
    return handleAdminRouteError(err);
  }
}