import { describe, expect, it, afterEach, beforeEach } from "vitest";
import { prisma } from "@/lib/prisma";
import { createAdminPasskey, deleteAdminPasskey } from "@/lib/webauthn-passkeys";
import { setAllowPasswordLogin } from "@/lib/admin-security-settings";

describe("password login toggle concurrency", () => {
  async function restore() {
    await prisma.adminPasskey.deleteMany();
    await prisma.adminSecuritySetting.upsert({
      where: { id: 1 },
      create: { id: 1, allowPasswordLogin: true },
      update: { allowPasswordLogin: true }
    });
  }

  beforeEach(restore);
  afterEach(restore);

  it("cannot leave zero passkeys with password login disabled after concurrent ops", async () => {
    const only = await createAdminPasskey({
      credentialId: `cred-concurrent-${Date.now()}`,
      publicKey: "cHVibGlj",
      counter: 0,
      deviceName: "Only"
    });

    await Promise.all([
      setAllowPasswordLogin(false),
      deleteAdminPasskey(only.id)
    ]);

    const remaining = await prisma.adminPasskey.count();
    const settings = await prisma.adminSecuritySetting.findUnique({ where: { id: 1 } });
    const passwordOff = settings?.allowPasswordLogin === false;
    expect(passwordOff && remaining === 0).toBe(false);
  });
});