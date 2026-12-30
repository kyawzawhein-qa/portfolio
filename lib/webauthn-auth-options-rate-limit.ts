import { createHash } from "crypto";
import { getNextAuthSecretOrThrow } from "@/lib/auth-secrets";
import { checkPersistedRateLimit } from "@/lib/blog-engagement/db-rate-limit";

const WINDOW_MS = 60_000;
const MAX_PER_IP = 30;

function hashIp(ip: string): string {
  try {
    const pepper = getNextAuthSecretOrThrow();
    return createHash("sha256").update(`webauthn-opt:${pepper}:${ip}`).digest("hex").slice(0, 40);
  } catch {
    return createHash("sha256").update(`webauthn-opt:${ip}`).digest("hex").slice(0, 40);
  }
}

/** Unauthenticated passkey login options (per hashed IP). */
export async function rateLimitWebAuthnAuthenticationOptions(
  clientIp: string
): Promise<{ ok: true } | { ok: false }> {
  const bucketKey = `webauthn:auth-options:${hashIp(clientIp)}`;
  return checkPersistedRateLimit(bucketKey, { windowMs: WINDOW_MS, max: MAX_PER_IP });
}