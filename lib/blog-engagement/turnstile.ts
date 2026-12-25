import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";

export const TURNSTILE_TEST_SITE_KEY = "1x00000000000000000000AA";
export const TURNSTILE_TEST_SECRET_KEY = "1x0000000000000000000000000000000AA";
export const TURNSTILE_COMMENT_ACTION = "blog-comment";

export function getTurnstileSecretKey(): string | null {
  return process.env.TURNSTILE_SECRET_KEY?.trim() || null;
}

export function getTurnstileSiteKey(): string {
  return process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || TURNSTILE_TEST_SITE_KEY;
}

type SiteverifyResponse = {
  success?: boolean;
  hostname?: string;
  action?: string;
  "error-codes"?: string[];
};

function allowTestTurnstileKeys(): boolean {
  return (
    process.env.CI === "true" ||
    process.env.VITEST === "true" ||
    process.env.NODE_ENV === "test" ||
    process.env.NODE_ENV === "development"
  );
}

function isProductionRuntime(): boolean {
  return (
    process.env.NODE_ENV === "production" &&
    process.env.CI !== "true" &&
    process.env.VITEST !== "true"
  );
}

export function isTurnstileTestSecret(secret: string): boolean {
  return secret === TURNSTILE_TEST_SECRET_KEY;
}

/** Never use Cloudflare's public test secret in production (fail closed). */
export function resolveTurnstileSecret(): string | null {
  const configured = getTurnstileSecretKey();
  if (configured) {
    if (isTurnstileTestSecret(configured) && isProductionRuntime()) {
      return null;
    }
    return configured;
  }
  if (allowTestTurnstileKeys()) return TURNSTILE_TEST_SECRET_KEY;
  return null;
}

function expectedHostnames(): string[] {
  const raw = process.env.TURNSTILE_EXPECTED_HOSTNAMES?.trim();
  if (raw) {
    return raw
      .split(",")
      .map((part) => part.trim().toLowerCase())
      .filter(Boolean);
  }
  if (allowTestTurnstileKeys()) return ["localhost", "127.0.0.1"];
  return [];
}

function tokenHash(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

async function consumeTurnstileToken(token: string): Promise<boolean> {
  const hash = tokenHash(token);
  try {
    await prisma.turnstileTokenUse.create({ data: { tokenHash: hash } });
    return true;
  } catch (error: unknown) {
    const code = typeof error === "object" && error && "code" in error ? (error as { code: string }).code : "";
    if (code === "P2002") return false;
    throw error;
  }
}

export async function verifyTurnstileToken(
  token: string,
  remoteIp: string | null,
  fetchImpl: typeof fetch = fetch
): Promise<boolean> {
  const secret = resolveTurnstileSecret();
  if (!secret || !token.trim()) return false;

  const body = new URLSearchParams({
    secret,
    response: token
  });
  if (remoteIp) body.set("remoteip", remoteIp);

  const res = await fetchImpl("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body
  });

  if (!res.ok) return false;
  const data = (await res.json()) as SiteverifyResponse;
  if (data.success !== true) return false;

  const usingTestSecret = isTurnstileTestSecret(secret) && allowTestTurnstileKeys();
  const allowedHosts = expectedHostnames();
  if (!usingTestSecret && allowedHosts.length > 0 && data.hostname) {
    const host = data.hostname.toLowerCase();
    if (!allowedHosts.includes(host)) return false;
  }

  const expectedAction = process.env.TURNSTILE_ACTION?.trim() || TURNSTILE_COMMENT_ACTION;
  if (!usingTestSecret && data.action && data.action !== expectedAction) return false;

  if (usingTestSecret) {
    return true;
  }

  return consumeTurnstileToken(token);
}