import { prisma } from "@/lib/prisma";

const SETTINGS_ID = 1;

export async function getAdminSecuritySettings() {
  return prisma.adminSecuritySetting.upsert({
    where: { id: SETTINGS_ID },
    create: { id: SETTINGS_ID, allowPasswordLogin: true },
    update: {}
  });
}

export function isPasswordLoginForceEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return (env.ADMIN_PASSWORD_LOGIN_FORCE_ENABLE || "").trim().toLowerCase() === "true";
}

export async function isPasswordLoginAllowed(env: NodeJS.ProcessEnv = process.env): Promise<boolean> {
  if (isPasswordLoginForceEnabled(env)) return true;
  const settings = await getAdminSecuritySettings();
  return settings.allowPasswordLogin;
}

export async function countAdminPasskeys(): Promise<number> {
  return prisma.adminPasskey.count();
}

export async function canDisablePasswordLogin(): Promise<boolean> {
  const count = await countAdminPasskeys();
  return count >= 1;
}

export async function setAllowPasswordLogin(allow: boolean): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (!allow) {
    const count = await countAdminPasskeys();
    if (count < 1) {
      return { ok: false, reason: "Register at least one passkey before disabling password login." };
    }
  }
  await prisma.adminSecuritySetting.upsert({
    where: { id: SETTINGS_ID },
    create: { id: SETTINGS_ID, allowPasswordLogin: allow },
    update: { allowPasswordLogin: allow }
  });
  return { ok: true };
}