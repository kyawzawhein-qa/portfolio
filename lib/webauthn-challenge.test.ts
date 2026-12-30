import { describe, expect, it, beforeEach } from "vitest";
import { prisma } from "@/lib/prisma";
import { consumeWebAuthnChallenge, createWebAuthnChallengeRecord } from "@/lib/webauthn-challenge";

describe("webauthn challenge store", () => {
  beforeEach(async () => {
    await prisma.adminWebAuthnChallenge.deleteMany();
  });

  it("rejects challenge replay", async () => {
    const bindKey = "bind-test";
    await createWebAuthnChallengeRecord({
      challenge: "challenge-1",
      purpose: "authentication",
      bindKey
    });

    const first = await consumeWebAuthnChallenge({
      challenge: "challenge-1",
      purpose: "authentication",
      bindKey
    });
    expect(first.ok).toBe(true);

    const replay = await consumeWebAuthnChallenge({
      challenge: "challenge-1",
      purpose: "authentication",
      bindKey
    });
    expect(replay.ok).toBe(false);
    if (!replay.ok) expect(replay.reason).toBe("replay");
  });

  it("rejects bind key mismatch", async () => {
    await createWebAuthnChallengeRecord({
      challenge: "challenge-2",
      purpose: "registration",
      bindKey: "expected"
    });
    const result = await consumeWebAuthnChallenge({
      challenge: "challenge-2",
      purpose: "registration",
      bindKey: "wrong"
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("bind_mismatch");
  });
});