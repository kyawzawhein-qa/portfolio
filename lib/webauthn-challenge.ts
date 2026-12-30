import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { CHALLENGE_TTL_MS } from "@/lib/webauthn-config";

export type WebAuthnChallengePurpose = "authentication" | "registration" | "reauthentication";

export async function purgeExpiredWebAuthnChallenges(): Promise<void> {
  await prisma.adminWebAuthnChallenge.deleteMany({
    where: { expiresAt: { lt: new Date() } }
  });
}

export async function createWebAuthnChallengeRecord(opts: {
  challenge: string;
  purpose: WebAuthnChallengePurpose;
  bindKey: string;
}): Promise<void> {
  await purgeExpiredWebAuthnChallenges();
  const expiresAt = new Date(Date.now() + CHALLENGE_TTL_MS);
  await prisma.adminWebAuthnChallenge.create({
    data: {
      challenge: opts.challenge,
      purpose: opts.purpose,
      bindKey: opts.bindKey,
      expiresAt
    }
  });
}

export async function consumeWebAuthnChallenge(opts: {
  challenge: string;
  purpose: WebAuthnChallengePurpose;
  bindKey: string;
}): Promise<{ ok: true } | { ok: false; reason: "missing" | "replay" | "expired" | "bind_mismatch" }> {
  const row = await prisma.adminWebAuthnChallenge.findUnique({
    where: { challenge: opts.challenge }
  });
  if (!row) return { ok: false, reason: "missing" };
  if (row.purpose !== opts.purpose) return { ok: false, reason: "missing" };
  if (row.bindKey !== opts.bindKey) return { ok: false, reason: "bind_mismatch" };
  if (row.usedAt) return { ok: false, reason: "replay" };
  if (row.expiresAt.getTime() < Date.now()) return { ok: false, reason: "expired" };

  const updated = await prisma.adminWebAuthnChallenge.updateMany({
    where: { id: row.id, usedAt: null },
    data: { usedAt: new Date() }
  });
  if (updated.count === 0) return { ok: false, reason: "replay" };
  return { ok: true };
}

export function newWebAuthnBindKey(): string {
  return randomBytes(32).toString("base64url");
}