import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { rateLimitWebAuthnAuthenticationOptions } from "@/lib/webauthn-auth-options-rate-limit";

describe("rateLimitWebAuthnAuthenticationOptions", () => {
  it("limits repeated unauthenticated option requests per IP", async () => {
    const ip = `test-webauthn-opt-${Date.now()}`;
    let last: { ok: boolean } = { ok: true };
    for (let i = 0; i < 35; i++) {
      last = await rateLimitWebAuthnAuthenticationOptions(ip);
    }
    expect(last.ok).toBe(false);
    await prisma.engagementRateBucket.deleteMany({
      where: { bucketKey: { startsWith: "webauthn:auth-options:" } }
    });
  });
});