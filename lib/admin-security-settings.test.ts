import { describe, expect, it, afterEach, beforeEach } from "vitest";
import { prisma } from "@/lib/prisma";
import { setAllowPasswordLogin } from "@/lib/admin-security-settings";

describe("password login toggle guard", () => {
  async function resetAdminSecurityDefaults() {
    await prisma.adminPasskey.deleteMany();
    await prisma.adminSecuritySetting.upsert({
      where: { id: 1 },
      create: { id: 1, allowPasswordLogin: true },
      update: { allowPasswordLogin: true }
    });
  }

  beforeEach(resetAdminSecurityDefaults);
  afterEach(resetAdminSecurityDefaults);

  it("cannot disable password login without a registered passkey", async () => {
    const result = await setAllowPasswordLogin(false);
    expect(result.ok).toBe(false);
  });

  it("allows disabling password login when a passkey exists", async () => {
    await prisma.adminPasskey.create({
      data: {
        credentialId: "cred",
        publicKey: "cHVibGlj",
        counter: 0,
        deviceName: "Laptop"
      }
    });
    const result = await setAllowPasswordLogin(false);
    expect(result.ok).toBe(true);
    const settings = await prisma.adminSecuritySetting.findUnique({ where: { id: 1 } });
    expect(settings?.allowPasswordLogin).toBe(false);
  });
});