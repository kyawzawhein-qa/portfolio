import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/requireAdmin";
import { listAdminPasskeys } from "@/lib/webauthn-passkeys";
import { handleAdminRouteError } from "@/lib/admin-api";

export async function GET() {
  try {
    await requireAdminApi();
    const passkeys = await listAdminPasskeys();
    return NextResponse.json({
      passkeys: passkeys.map((p) => ({
        ...p,
        createdAt: p.createdAt.toISOString(),
        lastUsedAt: p.lastUsedAt?.toISOString() ?? null
      }))
    });
  } catch (err) {
    return handleAdminRouteError(err);
  }
}