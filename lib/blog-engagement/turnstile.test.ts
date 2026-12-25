import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    turnstileTokenUse: {
      create: vi.fn().mockResolvedValue({ tokenHash: "abc" })
    }
  }
}));

import { resolveTurnstileSecret, verifyTurnstileToken } from "@/lib/blog-engagement/turnstile";

describe("resolveTurnstileSecret", () => {
  const env = process.env;

  afterEach(() => {
    process.env = { ...env };
  });

  it("fails closed in production without a secret", () => {
    process.env = { ...env, NODE_ENV: "production" };
    delete process.env.CI;
    delete process.env.VITEST;
    delete process.env.TURNSTILE_SECRET_KEY;
    expect(resolveTurnstileSecret()).toBeNull();
  });

  it("rejects the public test secret in production", () => {
    process.env = {
      ...env,
      NODE_ENV: "production",
      TURNSTILE_SECRET_KEY: "1x0000000000000000000000000000000AA"
    };
    delete process.env.CI;
    delete process.env.VITEST;
    expect(resolveTurnstileSecret()).toBeNull();
  });
});

describe("verifyTurnstileToken", () => {
  it("returns true when siteverify succeeds", async () => {
    process.env.TURNSTILE_SECRET_KEY = "unit-test-secret";
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, hostname: "localhost", action: "blog-comment" })
    });
    const ok = await verifyTurnstileToken("test.token-ok", "127.0.0.1", fetchMock as unknown as typeof fetch);
    expect(ok).toBe(true);
    expect(fetchMock).toHaveBeenCalled();
  });

  it("returns false on failure", async () => {
    process.env.TURNSTILE_SECRET_KEY = "unit-test-secret";
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: false })
    });
    const ok = await verifyTurnstileToken("test.token-fail", null, fetchMock as unknown as typeof fetch);
    expect(ok).toBe(false);
  });
});