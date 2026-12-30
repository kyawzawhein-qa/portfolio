import { createHmac, timingSafeEqual } from "crypto";
import { getNextAuthSecretOrThrow } from "@/lib/auth-secrets";
import { REAUTH_MAX_AGE_MS } from "@/lib/webauthn-config";

function signReauthTimestamp(ts: number, bindKey: string, secret: string): string {
  return createHmac("sha256", secret).update(`reauth:${bindKey}:${ts}`).digest("base64url");
}

export function createReauthCookieValue(bindKey: string, env: NodeJS.ProcessEnv = process.env): string {
  const secret = getNextAuthSecretOrThrow(env);
  const ts = Date.now();
  const sig = signReauthTimestamp(ts, bindKey, secret);
  return `${ts}.${sig}`;
}

export function parseReauthCookieValue(
  value: string | undefined,
  bindKey: string,
  env: NodeJS.ProcessEnv = process.env
): { valid: boolean } {
  if (!value || !bindKey) return { valid: false };
  const parts = value.split(".");
  if (parts.length !== 2) return { valid: false };
  const ts = Number(parts[0]);
  const sig = parts[1];
  if (!Number.isFinite(ts) || !sig) return { valid: false };
  if (Date.now() - ts > REAUTH_MAX_AGE_MS) return { valid: false };

  let secret: string;
  try {
    secret = getNextAuthSecretOrThrow(env);
  } catch {
    return { valid: false };
  }

  const expected = signReauthTimestamp(ts, bindKey, secret);
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return { valid: false };
  } catch {
    return { valid: false };
  }
  return { valid: true };
}

export function reauthCookieOptions(env: NodeJS.ProcessEnv = process.env) {
  const secure = env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure,
    sameSite: "lax" as const,
    path: "/",
    maxAge: Math.floor(REAUTH_MAX_AGE_MS / 1000)
  };
}