import { describe, expect, it, beforeEach } from "vitest";
import { consumePasskeyLoginToken, issuePasskeyLoginToken } from "@/lib/passkey-login-token";

describe("passkey login token", () => {
  beforeEach(async () => {
    const { prisma } = await import("@/lib/prisma");
    await prisma.adminPasskeyLoginToken.deleteMany();
  });

  it("single-use tokens cannot be redeemed twice", async () => {
    const token = await issuePasskeyLoginToken();
    expect(await consumePasskeyLoginToken(token)).toBe(true);
    expect(await consumePasskeyLoginToken(token)).toBe(false);
  });
});