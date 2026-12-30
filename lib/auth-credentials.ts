import { timingSafeEqual } from "crypto";
import { compare } from "bcryptjs";
import { isPlaceholderAdminPassword } from "@/lib/auth-secrets";

export async function verifyAdminPassword(
  password: string,
  env: {
    NODE_ENV?: string;
    ADMIN_PASSWORD_HASH?: string;
    ADMIN_PASSWORD?: string;
  } = process.env
): Promise<boolean> {
  const adminPasswordHash = (env.ADMIN_PASSWORD_HASH || "").trim();
  const adminPassword = (env.ADMIN_PASSWORD || "").trim();
  const isProduction = env.NODE_ENV === "production";

  if (adminPasswordHash) {
    try {
      return await compare(password, adminPasswordHash);
    } catch {
      return false;
    }
  }
  if (isProduction) {
    return false;
  }
  if (!adminPassword || isPlaceholderAdminPassword(adminPassword)) {
    return false;
  }
  const a = Buffer.from(password, "utf8");
  const b = Buffer.from(adminPassword, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}