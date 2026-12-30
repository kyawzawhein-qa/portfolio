import { describe, expect, it, afterEach, beforeEach } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  createAdminPasskey,
  deleteAdminPasskey,
  isPasskeyCounterReplay,
  updatePasskeyCounter
} from "@/lib/webauthn-passkeys";
import { setAllowPasswordLogin } from "@/lib/admin-security-settings";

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

  describe("isPasskeyCounterReplay", () => {
    it("allows 0->0 synced passkeys", () => {
      expect(isPasskeyCounterReplay(0n, 0)).toBe(false);
    });
    it("rejects 5->5", () => {
      expect(isPasskeyCounterReplay(5n, 5)).toBe(true);
    });
    it("rejects 5->3", () => {
      expect(isPasskeyCounterReplay(5n, 3)).toBe(true);
    });
    it("allows 0->1", () => {
      expect(isPasskeyCounterReplay(0n, 1)).toBe(false);
    });
  });

  it("accepts repeated 0->0 counter updates (synced authenticator)", async () => {
    const row = await createAdminPasskey({
      credentialId: "cred-synced",
      publicKey: "cHVibGlj",
      counter: 0,
      deviceName: "iCloud Keychain"
    });

    expect((await updatePasskeyCounter(row.id, 0)).ok).toBe(true);
    expect((await updatePasskeyCounter(row.id, 0)).ok).toBe(true);
  });

  it("rejects signature counter replay when counter is non-zero", async () => {
    const row = await createAdminPasskey({
      credentialId: "cred-1",
      publicKey: "cHVibGlj",
      counter: 5,
      deviceName: "Test"
    });

    const ok = await updatePasskeyCounter(row.id, 6);
    expect(ok.ok).toBe(true);

    const replay = await updatePasskeyCounter(row.id, 6);
    expect(replay.ok).toBe(false);
    if (!replay.ok) expect(replay.reason).toBe("counter_regression");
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

  it("concurrent deletes cannot leave zero passkeys with password login off", async () => {
    const a = await createAdminPasskey({
      credentialId: "cred-a",
      publicKey: "cHVibGlj",
      counter: 0,
      deviceName: "A"
    });
    const b = await createAdminPasskey({
      credentialId: "cred-b",
      publicKey: "cHVibGlj",
      counter: 0,
      deviceName: "B"
    });
    const toggle = await setAllowPasswordLogin(false);
    expect(toggle.ok).toBe(true);

    await Promise.all([deleteAdminPasskey(a.id), deleteAdminPasskey(b.id)]);
    const settings = await prisma.adminSecuritySetting.findUnique({ where: { id: 1 } });
    if (settings?.allowPasswordLogin === false) {
      expect(await prisma.adminPasskey.count()).toBeGreaterThan(0);
    }
  });
});