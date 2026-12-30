import { describe, expect, it, beforeEach, afterEach } from "vitest";
import { prisma } from "@/lib/prisma";
import { auditBreakGlassPasswordLoginIfNeeded } from "@/lib/admin-break-glass-audit";

describe("break-glass password login audit", () => {
  const env = {
    ADMIN_PASSWORD_LOGIN_FORCE_ENABLE: "true",
    NEXTAUTH_SECRET: "test-nextauth-secret-at-least-32-characters-long",
    NODE_ENV: "test"
  } as NodeJS.ProcessEnv;

  beforeEach(async () => {
    await prisma.adminAuditLog.deleteMany();
    await prisma.adminSecuritySetting.upsert({
      where: { id: 1 },
      create: { id: 1, allowPasswordLogin: false },
      update: { allowPasswordLogin: false }
    });
  });

  afterEach(() => {
    delete process.env.ADMIN_PASSWORD_LOGIN_FORCE_ENABLE;
  });

  it("writes audit log when break-glass env is used with password login disabled", async () => {
    await auditBreakGlassPasswordLoginIfNeeded("203.0.113.1", env);
    const entry = await prisma.adminAuditLog.findFirst({
      where: { action: "break_glass_password_login" }
    });
    expect(entry).not.toBeNull();
  });

  it("does not audit when password login remains enabled", async () => {
    await prisma.adminSecuritySetting.update({
      where: { id: 1 },
      data: { allowPasswordLogin: true }
    });
    await auditBreakGlassPasswordLoginIfNeeded("203.0.113.1", env);
    const entry = await prisma.adminAuditLog.findFirst({
      where: { action: "break_glass_password_login" }
    });
    expect(entry).toBeNull();
  });
});