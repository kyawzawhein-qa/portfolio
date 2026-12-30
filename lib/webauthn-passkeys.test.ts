import { describe, expect, it, afterEach, beforeEach } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  createAdminPasskey,
  deleteAdminPasskey,
  updatePasskeyCounter
} from "@/lib/webauthn-passkeys";

describe("admin passkey persistence", () => {
  async function resetPasskeyTestFixture() {
    await prisma.adminPasskey.deleteMany();
    await prisma.adminSecuritySetting.upsert({
      where: { id: 1 },
      create: { id: 1, allowPasswordLogin: false },
      update: { allowPasswordLogin: false }
    });
  }

  async function restoreDefaultsForSharedDb() {
    await prisma.adminPasskey.deleteMany();
    await prisma.adminSecuritySetting.upsert({
      where: { id: 1 },
      create: { id: 1, allowPasswordLogin: true },
      update: { allowPasswordLogin: true }
    });
  }

  beforeEach(resetPasskeyTestFixture);
  afterEach(restoreDefaultsForSharedDb);

  it("rejects signature counter regression (cloned authenticator)", async () => {
    const row = await createAdminPasskey({
      credentialId: "cred-1",
      publicKey: "cHVibGlj",
      counter: 3,
      deviceName: "Test"
    });

    const ok = await updatePasskeyCounter(row.id, 4);
    expect(ok.ok).toBe(true);

    const bad = await updatePasskeyCounter(row.id, 4);
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.reason).toBe("counter_regression");
  });

  it("blocks deleting the last passkey when password login is disabled", async () => {
    const row = await createAdminPasskey({
      credentialId: "cred-only",
      publicKey: "cHVibGlj",
      counter: 0,
      deviceName: "Only"
    });

    const result = await deleteAdminPasskey(row.id);
    expect(result.ok).toBe(false);
  });

  it("allows deleting the last passkey when password login is enabled", async () => {
    await prisma.adminSecuritySetting.update({
      where: { id: 1 },
      data: { allowPasswordLogin: true }
    });
    const row = await createAdminPasskey({
      credentialId: "cred-del",
      publicKey: "cHVibGlj",
      counter: 0,
      deviceName: "Only"
    });
    const result = await deleteAdminPasskey(row.id);
    expect(result.ok).toBe(true);
  });
});