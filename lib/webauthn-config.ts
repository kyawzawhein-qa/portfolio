/**
 * WebAuthn relying party configuration. Passkeys are disabled in production when unset (fail closed).
 */

export const WEBAUTHN_BIND_COOKIE = "admin_wa_bind";
export const WEBAUTHN_REAUTH_COOKIE = "admin_reauth";
export const REAUTH_MAX_AGE_MS = 5 * 60 * 1000;
export const CHALLENGE_TTL_MS = 5 * 60 * 1000;
export const PASSKEY_LOGIN_TOKEN_TTL_MS = 60 * 1000;

const RP_NAME = "Portfolio Admin";

export function parseWebAuthnOrigins(raw: string | undefined): string[] {
  if (!raw?.trim()) return [];
  return raw
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function resolveWebAuthnRpId(env: NodeJS.ProcessEnv = process.env): string | null {
  const rpId = (env.WEBAUTHN_RP_ID || "").trim();
  if (rpId) return rpId;
  if (env.NODE_ENV === "production") return null;
  const url = (env.NEXTAUTH_URL || "http://localhost:3000").trim();
  try {
    return new URL(url).hostname;
  } catch {
    return "localhost";
  }
}

export function resolveWebAuthnOrigins(env: NodeJS.ProcessEnv = process.env): string[] {
  const fromEnv = parseWebAuthnOrigins(env.WEBAUTHN_ORIGINS);
  if (fromEnv.length > 0) return fromEnv;
  if (env.NODE_ENV === "production") return [];
  const url = (env.NEXTAUTH_URL || "http://localhost:3000").trim();
  try {
    return [new URL(url).origin];
  } catch {
    return ["http://localhost:3000"];
  }
}

/** Passkey flows run only when RP ID and at least one origin are configured (prod: env required). */
export function isWebAuthnPasskeyEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  const rpId = resolveWebAuthnRpId(env);
  const origins = resolveWebAuthnOrigins(env);
  if (!rpId || origins.length === 0) return false;
  if (env.NODE_ENV === "production") {
    const hasRp = Boolean((env.WEBAUTHN_RP_ID || "").trim());
    const hasOrigins = parseWebAuthnOrigins(env.WEBAUTHN_ORIGINS).length > 0;
    return hasRp && hasOrigins;
  }
  return true;
}

export function getWebAuthnRpSettings(env: NodeJS.ProcessEnv = process.env): {
  rpID: string;
  rpName: string;
  expectedOrigin: string;
  expectedOrigins: string[];
} | null {
  if (!isWebAuthnPasskeyEnabled(env)) return null;
  const rpID = resolveWebAuthnRpId(env)!;
  const expectedOrigins = resolveWebAuthnOrigins(env);
  return {
    rpID,
    rpName: RP_NAME,
    expectedOrigin: expectedOrigins[0]!,
    expectedOrigins
  };
}