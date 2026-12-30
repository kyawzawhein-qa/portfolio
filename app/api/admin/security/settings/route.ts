import { NextResponse } from "next/server";
import { assertValidMutationOrigin } from "@/lib/admin-csrf";
import { requireAdminApi } from "@/lib/requireAdmin";
import {
  canDisablePasswordLogin,
  countAdminPasskeys,
  getAdminSecuritySettings,
  isPasswordLoginForceEnabled,
  setAllowPasswordLogin
} from "@/lib/admin-security-settings";
import { isWebAuthnPasskeyEnabled } from "@/lib/webauthn-config";
import { clientIpFromRequest, handleAdminRouteError, jsonError } from "@/lib/admin-api";
import { assertFreshReauth } from "@/lib/admin-reauth-request";
import { writeAdminAuditLog } from "@/lib/admin-audit";
import { readAdminJsonBody } from "@/lib/admin-json-body";

export async function GET() {
  try {
    await requireAdminApi();
    const settings = await getAdminSecuritySettings();
    const passkeyCount = await countAdminPasskeys();
    return NextResponse.json({
      allowPasswordLogin: settings.allowPasswordLogin,
      passkeyCount,
      passkeysEnabled: isWebAuthnPasskeyEnabled(),
      passwordLoginForceEnabled: isPasswordLoginForceEnabled(),
      canDisablePasswordLogin: passkeyCount >= 1
    });
  } catch (err) {
    return handleAdminRouteError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    assertValidMutationOrigin(request);
    await requireAdminApi();
    await assertFreshReauth();

    const body = await readAdminJsonBody<{ allowPasswordLogin?: boolean }>(request);
    if (typeof body.allowPasswordLogin !== "boolean") {
      return jsonError("allowPasswordLogin must be a boolean", 400);
    }

    if (!body.allowPasswordLogin && !(await canDisablePasswordLogin())) {
      return jsonError("Register at least one passkey before disabling password login.", 400);
    }

    const result = await setAllowPasswordLogin(body.allowPasswordLogin);
    if (!result.ok) return jsonError(result.reason, 400);

    await writeAdminAuditLog({
      action: "password_login_toggle",
      detail: body.allowPasswordLogin ? "enabled" : "disabled",
      clientIp: clientIpFromRequest(request)
    });

    return NextResponse.json({ ok: true, allowPasswordLogin: body.allowPasswordLogin });
  } catch (err) {
    return handleAdminRouteError(err);
  }
}