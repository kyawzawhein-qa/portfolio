import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";
import { getNextAuthSecretOrThrow } from "@/lib/auth-secrets";

export type AdminAuditAction =
  | "passkey_login"
  | "passkey_register"
  | "passkey_rename"
  | "passkey_delete"
  | "password_login_toggle"
  | "reauth_password"
  | "break_glass_password_login";

function hashIp(ip: string): string {
  try {
    const pepper = getNextAuthSecretOrThrow();
    return createHash("sha256").update(`${pepper}:admin-audit:${ip}`).digest("hex").slice(0, 32);
  } catch {
    return createHash("sha256").update(`audit:${ip}`).digest("hex").slice(0, 32);
  }
}

export async function writeAdminAuditLog(opts: {
  action: AdminAuditAction;
  detail?: string;
  clientIp?: string;
}): Promise<void> {
  const ipHash = opts.clientIp ? hashIp(opts.clientIp) : null;
  await prisma.adminAuditLog.create({
    data: {
      action: opts.action,
      detail: opts.detail?.slice(0, 500) ?? null,
      ipHash
    }
  });
}