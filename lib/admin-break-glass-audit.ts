import { writeAdminAuditLog } from "@/lib/admin-audit";
import { getAdminSecuritySettings, isPasswordLoginForceEnabled } from "@/lib/admin-security-settings";

export async function auditBreakGlassPasswordLoginIfNeeded(
  clientIp: string,
  env: NodeJS.ProcessEnv = process.env
): Promise<void> {
  if (!isPasswordLoginForceEnabled(env)) return;
  const settings = await getAdminSecuritySettings();
  if (settings.allowPasswordLogin) return;
  await writeAdminAuditLog({
    action: "break_glass_password_login",
    clientIp
  });
}