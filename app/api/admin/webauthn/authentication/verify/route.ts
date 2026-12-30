import { NextResponse } from "next/server";
import { assertValidMutationOrigin } from "@/lib/admin-csrf";
import { resolveBindKeyFromCookies } from "@/lib/webauthn-bind";
import { isWebAuthnPasskeyEnabled } from "@/lib/webauthn-config";
import { verifyAuthentication } from "@/lib/webauthn-service";
import { clientIpFromRequest, handleAdminRouteError, jsonError } from "@/lib/admin-api";
import {
  checkAdminLoginAllowed,
  clearAdminLoginFailures,
  recordAdminLoginFailure
} from "@/lib/admin-login-throttle";
import { getNextAuthSecretOrThrow } from "@/lib/auth-secrets";
import { issuePasskeyLoginToken } from "@/lib/passkey-login-token";
import { writeAdminAuditLog } from "@/lib/admin-audit";
import { readAdminJsonBody } from "@/lib/admin-json-body";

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
    if (!isWebAuthnPasskeyEnabled()) {
      return jsonError("Passkey login is not configured", 503);
    }

    const ip = clientIpFromRequest(request);
    const throttle = await checkAdminLoginAllowed(ip, throttlePepper());
    if (!throttle.allowed) {
      return jsonError("Too many attempts. Try again later.", 429);
    }

    const { bindKey } = resolveBindKeyFromCookies();
    const body = await readAdminJsonBody<{ credential?: unknown }>(request);
    if (!body.credential) return jsonError("Missing credential", 400);

    const verified = await verifyAuthentication(bindKey, body.credential, "authentication");
    if (!verified.ok) {
      await recordAdminLoginFailure(ip, throttlePepper());
      return jsonError("Passkey verification failed", 401);
    }

    await clearAdminLoginFailures(ip, throttlePepper());
    const loginToken = await issuePasskeyLoginToken();
    await writeAdminAuditLog({
      action: "passkey_login",
      detail: `passkey:${verified.passkeyId}`,
      clientIp: ip
    });

    return NextResponse.json({ loginToken });
  } catch (err) {
    return handleAdminRouteError(err);
  }
}