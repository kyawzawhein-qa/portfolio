import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";

vi.mock("@simplewebauthn/server", async () => {
  const actual = await vi.importActual<typeof import("@simplewebauthn/server")>("@simplewebauthn/server");
  return {
    ...actual,
    verifyRegistrationResponse: vi.fn(async () => ({
      verified: true,
      registrationInfo: {
        credential: {
          id: `mock-cred-${Date.now()}`,
          publicKey: new Uint8Array([1, 2, 3]),
          counter: 0,
          transports: ["internal"]
        },
        credentialDeviceType: "singleDevice",
        credentialBackedUp: false
      }
    })),
    verifyAuthenticationResponse: vi.fn(async () => ({
      verified: true,
      authenticationInfo: {
        newCounter: 1
      }
    })),
    generateAuthenticationOptions: vi.fn(async (opts) => ({
      challenge: "mock-challenge",
      rpId: opts.rpID,
      allowCredentials: opts.allowCredentials
    }))
  };
});

describe("webauthn verify helpers", () => {
  beforeEach(async () => {
    await prisma.adminPasskey.deleteMany();
    await prisma.adminWebAuthnChallenge.deleteMany();
    await prisma.adminPasskeyLoginToken.deleteMany();
    process.env.WEBAUTHN_RP_ID = "localhost";
    process.env.WEBAUTHN_ORIGINS = "http://localhost:3000";
    process.env.NEXTAUTH_URL = "http://localhost:3000";
  });

  it("verifies mocked registration and stores passkey", async () => {
    const { createWebAuthnChallengeRecord } = await import("@/lib/webauthn-challenge");
    const { verifyRegistration } = await import("@/lib/webauthn-service");

    const challenge = "reg-challenge";
    await createWebAuthnChallengeRecord({
      challenge,
      purpose: "registration",
      bindKey: "bind"
    });

    const clientDataJSON = Buffer.from(
      JSON.stringify({ challenge, type: "webauthn.create" }),
      "utf8"
    ).toString("base64url");

    const result = await verifyRegistration(
      "bind",
      {
        id: "mock-cred-id",
        response: { clientDataJSON }
      },
      "Test device"
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      const stored = await prisma.adminPasskey.findUnique({ where: { id: result.passkeyId } });
      expect(stored?.deviceName).toBe("Test device");
    }
  });

  it("uses discoverable credentials for unauthenticated authentication options", async () => {
    const { createAuthenticationOptions } = await import("@/lib/webauthn-service");
    await prisma.adminPasskey.create({
      data: {
        credentialId: "leak-test-cred",
        publicKey: "AQID",
        counter: 0,
        deviceName: "Device"
      }
    });
    const options = await createAuthenticationOptions("bind", "authentication");
    expect(options.allowCredentials).toEqual([]);
  });

  it("verifies mocked authentication and bumps counter", async () => {
    const { createWebAuthnChallengeRecord } = await import("@/lib/webauthn-challenge");
    const { verifyAuthentication } = await import("@/lib/webauthn-service");

    const credentialId = `mock-cred-auth-${Date.now()}`;
    const passkey = await prisma.adminPasskey.create({
      data: {
        credentialId,
        publicKey: "AQID",
        counter: 0,
        deviceName: "Device"
      }
    });

    const challenge = "auth-challenge";
    await createWebAuthnChallengeRecord({
      challenge,
      purpose: "authentication",
      bindKey: "bind"
    });

    const clientDataJSON = Buffer.from(
      JSON.stringify({ challenge, type: "webauthn.get" }),
      "utf8"
    ).toString("base64url");

    const result = await verifyAuthentication(
      "bind",
      {
        id: credentialId,
        response: { clientDataJSON }
      },
      "authentication"
    );

    expect(result.ok).toBe(true);
    const updated = await prisma.adminPasskey.findUnique({ where: { id: passkey.id } });
    expect(updated?.counter).toBe(1n);
  });

  it("allows synced passkey authentication at counter 0", async () => {
    const { verifyAuthenticationResponse } = await import("@simplewebauthn/server");
    vi.mocked(verifyAuthenticationResponse).mockResolvedValueOnce({
      verified: true,
      authenticationInfo: { newCounter: 0 }
    } as Awaited<ReturnType<typeof verifyAuthenticationResponse>>);

    const { createWebAuthnChallengeRecord } = await import("@/lib/webauthn-challenge");
    const { verifyAuthentication } = await import("@/lib/webauthn-service");

    const credentialId = `mock-synced-${Date.now()}`;
    const passkey = await prisma.adminPasskey.create({
      data: {
        credentialId,
        publicKey: "AQID",
        counter: 0,
        deviceName: "Synced"
      }
    });

    await createWebAuthnChallengeRecord({
      challenge: "sync-challenge",
      purpose: "authentication",
      bindKey: "bind"
    });

    const clientDataJSON = Buffer.from(
      JSON.stringify({ challenge: "sync-challenge", type: "webauthn.get" }),
      "utf8"
    ).toString("base64url");

    const result = await verifyAuthentication(
      "bind",
      { id: credentialId, response: { clientDataJSON } },
      "authentication"
    );
    expect(result.ok).toBe(true);
    const updated = await prisma.adminPasskey.findUnique({ where: { id: passkey.id } });
    expect(updated?.counter).toBe(0n);
  });
});