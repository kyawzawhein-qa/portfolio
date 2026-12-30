import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { PASSKEY_LOGIN_TOKEN_TTL_MS } from "@/lib/webauthn-config";

export async function issuePasskeyLoginToken(): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + PASSKEY_LOGIN_TOKEN_TTL_MS);
  await prisma.adminPasskeyLoginToken.create({
    data: { token, expiresAt }
  });
  await prisma.adminPasskeyLoginToken.deleteMany({
    where: { expiresAt: { lt: new Date() } }
  });
  return token;
}

export async function consumePasskeyLoginToken(token: string): Promise<boolean> {
  const row = await prisma.adminPasskeyLoginToken.findUnique({ where: { token } });
  if (!row) return false;
  if (row.usedAt) return false;
  if (row.expiresAt.getTime() < Date.now()) return false;

  const updated = await prisma.adminPasskeyLoginToken.updateMany({
    where: { token, usedAt: null },
    data: { usedAt: new Date() }
  });
  return updated.count === 1;
}