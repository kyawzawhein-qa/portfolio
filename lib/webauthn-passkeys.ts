import { prisma } from "@/lib/prisma";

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
      deviceName: data.deviceName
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
  if (next <= prev) {
    return { ok: false, reason: "counter_regression" };
  }
  await prisma.adminPasskey.update({
    where: { id },
    data: { counter: next, lastUsedAt: new Date() }
  });
  return { ok: true };
}

export async function renameAdminPasskey(id: string, deviceName: string) {
  await prisma.adminPasskey.update({
    where: { id },
    data: { deviceName: deviceName.slice(0, 120) }
  });
}

export async function deleteAdminPasskey(id: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  const count = await prisma.adminPasskey.count();
  if (count <= 1) {
    const { isPasswordLoginAllowed } = await import("@/lib/admin-security-settings");
    const passwordOk = await isPasswordLoginAllowed();
    if (!passwordOk) {
      return {
        ok: false,
        reason: "Cannot remove the last passkey while password login is disabled."
      };
    }
  }
  await prisma.adminPasskey.delete({ where: { id } });
  return { ok: true };
}