import { prisma } from "@/lib/prisma";
import { isPasswordLoginForceEnabled } from "@/lib/admin-security-settings";
import { sanitizePasskeyDeviceName } from "@/lib/admin-passkey-device";

const SQLITE_TX = { isolationLevel: "Serializable" as const };

export function isPasskeyCounterReplay(stored: bigint, newCounter: number): boolean {
  const next = BigInt(newCounter);
  if (stored === 0n && next === 0n) return false;
  if (next <= stored) return true;
  return false;
}

export async function listAdminPasskeys() {
  return prisma.adminPasskey.findMany({
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      credentialId: true,
      deviceName: true,
      transports: true,
      createdAt: true,
      lastUsedAt: true
    }
  });
}

export async function getPasskeyByCredentialId(credentialId: string) {
  return prisma.adminPasskey.findUnique({ where: { credentialId } });
}

export async function getPasskeyById(id: string) {
  return prisma.adminPasskey.findUnique({ where: { id } });
}

export async function createAdminPasskey(data: {
  credentialId: string;
  publicKey: string;
  counter: number;
  transports?: string | null;
  deviceName: string;
}) {
  return prisma.adminPasskey.create({
    data: {
      credentialId: data.credentialId,
      publicKey: data.publicKey,
      counter: BigInt(data.counter),
      transports: data.transports ?? null,
      deviceName: sanitizePasskeyDeviceName(data.deviceName)
    }
  });
}

export async function updatePasskeyCounter(
  id: string,
  counter: number
): Promise<{ ok: true } | { ok: false; reason: "counter_regression" }> {
  const row = await prisma.adminPasskey.findUnique({ where: { id } });
  if (!row) return { ok: false, reason: "counter_regression" };
  const prev = row.counter;
  const next = BigInt(counter);
  if (isPasskeyCounterReplay(prev, counter)) {
    return { ok: false, reason: "counter_regression" };
  }

  const updated = await prisma.adminPasskey.updateMany({
    where: { id, counter: prev },
    data: { counter: next, lastUsedAt: new Date() }
  });
  if (updated.count === 0) {
    return { ok: false, reason: "counter_regression" };
  }
  return { ok: true };
}

export async function renameAdminPasskey(id: string, deviceName: string) {
  await prisma.adminPasskey.update({
    where: { id },
    data: { deviceName: sanitizePasskeyDeviceName(deviceName) }
  });
}

export async function deleteAdminPasskey(id: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  try {
    await prisma.$transaction(async (tx) => {
      const count = await tx.adminPasskey.count();
      if (count <= 1) {
        const settings = await tx.adminSecuritySetting.findUnique({ where: { id: 1 } });
        const allowPassword = settings?.allowPasswordLogin ?? true;
        const passwordOk = isPasswordLoginForceEnabled() || allowPassword;
        if (!passwordOk) {
          throw new Error("LAST_PASSKEY_GUARD");
        }
      }
      await tx.adminPasskey.delete({ where: { id } });
      const remaining = await tx.adminPasskey.count();
      if (remaining === 0) {
        const settings = await tx.adminSecuritySetting.findUnique({ where: { id: 1 } });
        const allowPassword = settings?.allowPasswordLogin ?? true;
        const passwordOk = isPasswordLoginForceEnabled() || allowPassword;
        if (!passwordOk) {
          throw new Error("LAST_PASSKEY_GUARD");
        }
      }
    }, SQLITE_TX);
    return { ok: true };
  } catch (err) {
    if (err instanceof Error && err.message === "LAST_PASSKEY_GUARD") {
      return {
        ok: false,
        reason: "Cannot remove the last passkey while password login is disabled."
      };
    }
    throw err;
  }
}