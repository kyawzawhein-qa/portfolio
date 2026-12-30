import { NextResponse } from "next/server";
import { assertValidMutationOrigin } from "@/lib/admin-csrf";
import { requireAdminApi } from "@/lib/requireAdmin";
import { deleteAdminPasskey, renameAdminPasskey } from "@/lib/webauthn-passkeys";
import { clientIpFromRequest, handleAdminRouteError, jsonError } from "@/lib/admin-api";
import { assertFreshReauth } from "@/lib/admin-reauth-request";
import { writeAdminAuditLog } from "@/lib/admin-audit";
import { readAdminJsonBody } from "@/lib/admin-json-body";

type Params = { params: { id: string } };

export async function PATCH(request: Request, { params }: Params) {
  try {
    assertValidMutationOrigin(request);
    await requireAdminApi();
    await assertFreshReauth();
    const body = await readAdminJsonBody<{ deviceName?: string }>(request);
    const deviceName = (body.deviceName || "").trim();
    if (!deviceName) return jsonError("Name required", 400);

    await renameAdminPasskey(params.id, deviceName);
    await writeAdminAuditLog({
      action: "passkey_rename",
      detail: `passkey:${params.id}`,
      clientIp: clientIpFromRequest(request)
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleAdminRouteError(err);
  }
}

export async function DELETE(request: Request, { params }: Params) {
  try {
    assertValidMutationOrigin(request);
    await requireAdminApi();
    await assertFreshReauth();

    const result = await deleteAdminPasskey(params.id);
    if (!result.ok) return jsonError(result.reason, 400);

    await writeAdminAuditLog({
      action: "passkey_delete",
      detail: `passkey:${params.id}`,
      clientIp: clientIpFromRequest(request)
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleAdminRouteError(err);
  }
}