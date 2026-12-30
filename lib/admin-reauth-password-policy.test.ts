import { describe, expect, it, beforeEach, afterEach } from "vitest";
import { isPasswordLoginAllowed, isPasswordLoginForceEnabled } from "@/lib/admin-security-settings";
import { prisma } from "@/lib/prisma";

describe("password re-auth policy (H1)", () => {
  afterEach(async () => {
    delete process.env.ADMIN_PASSWORD_LOGIN_FORCE_ENABLE;
    await prisma.adminSecuritySetting.upsert({
      where: { id: 1 },
      create: { id: 1, allowPasswordLogin: true },
      update: { allowPasswordLogin: true }
    });
  });

  beforeEach(async () => {
    await prisma.adminSecuritySetting.upsert({
      where: { id: 1 },
      create: { id: 1, allowPasswordLogin: false },
      update: { allowPasswordLogin: false }
    });
    delete process.env.ADMIN_PASSWORD_LOGIN_FORCE_ENABLE;
  });

  it("blocks password re-auth when password login is disabled without break-glass", async () => {
    expect(await isPasswordLoginAllowed()).toBe(false);
  });

  it("allows password re-auth when break-glass env is set", async () => {
    process.env.ADMIN_PASSWORD_LOGIN_FORCE_ENABLE = "true";
    expect(isPasswordLoginForceEnabled()).toBe(true);
    expect(await isPasswordLoginAllowed()).toBe(true);
  });
});