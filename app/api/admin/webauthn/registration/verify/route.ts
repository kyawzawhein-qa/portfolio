import { NextResponse } from "next/server";
import { assertValidMutationOrigin } from "@/lib/admin-csrf";
import { resolveBindKeyFromCookies } from "@/lib/webauthn-bind";
import { isWebAuthnPasskeyEnabled } from "@/lib/webauthn-config";
import { verifyRegistration } from "@/lib/webauthn-service";
import { clientIpFromRequest, handleAdminRouteError, jsonError } from "@/lib/admin-api";
import { requireAdminApi } from "@/lib/requireAdmin";
import { assertFreshReauth } from "@/lib/admin-reauth-request";
import { writeAdminAuditLog } from "@/lib/admin-audit";
import { readAdminJsonBody } from "@/lib/admin-json-body";

export async function POST(request: Request) {
  try {
    assertValidMutationOrigin(request);
    await requireAdminApi();
    await assertFreshReauth();
    if (!isWebAuthnPasskeyEnabled()) {
      return jsonError("Passkeys are not configured", 503);
    }

    const { bindKey } = resolveBindKeyFromCookies();
    const body = await readAdminJsonBody<{ credential?: unknown; deviceName?: string }>(request);
    if (!body.credential) return jsonError("Missing credential", 400);

    const verified = await verifyRegistration(bindKey, body.credential, body.deviceName || "Passkey");
    if (!verified.ok) {
      return jsonError("Registration failed", 400);
    }

    const ip = clientIpFromRequest(request);
    await writeAdminAuditLog({
      action: "passkey_register",
      detail: `passkey:${verified.passkeyId}`,
      clientIp: ip
    });

    return NextResponse.json({ ok: true, id: verified.passkeyId });
  } catch (err) {
    return handleAdminRouteError(err);
  }
}