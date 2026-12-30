import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type VerifiedAuthenticationResponse,
  type VerifiedRegistrationResponse
} from "@simplewebauthn/server";
import type { AuthenticatorTransportFuture } from "@simplewebauthn/types";
import { isoBase64URL } from "@simplewebauthn/server/helpers";
import { getWebAuthnRpSettings, isWebAuthnPasskeyEnabled } from "@/lib/webauthn-config";
import {
  consumeWebAuthnChallenge,
  createWebAuthnChallengeRecord,
  type WebAuthnChallengePurpose
} from "@/lib/webauthn-challenge";
import {
  createAdminPasskey,
  getPasskeyByCredentialId,
  listAdminPasskeys,
  updatePasskeyCounter
} from "@/lib/webauthn-passkeys";
import { sanitizePasskeyDeviceName } from "@/lib/admin-passkey-device";

const adminUsername = process.env.ADMIN_EMAIL || "kyawzawhein";

export async function createRegistrationOptions(bindKey: string) {
  if (!isWebAuthnPasskeyEnabled()) throw new Error("Passkeys are not configured");
  const rp = getWebAuthnRpSettings()!;

  const existing = await listAdminPasskeys();
  const excludeCredentials = existing.map((p) => ({
    id: p.credentialId,
    transports: p.transports
      ? (JSON.parse(p.transports) as AuthenticatorTransportFuture[])
      : undefined
  }));

  const options = await generateRegistrationOptions({
    rpName: rp.rpName,
    rpID: rp.rpID,
    userName: adminUsername,
    userID: new TextEncoder().encode("portfolio-admin"),
    userDisplayName: "Site Admin",
    attestationType: "none",
    excludeCredentials: excludeCredentials.map((c) => ({
      id: c.id,
      transports: c.transports
    })),
    authenticatorSelection: {
      residentKey: "preferred",
      userVerification: "required"
    }
  });

  await createWebAuthnChallengeRecord({
    challenge: options.challenge,
    purpose: "registration",
    bindKey
  });

  return options;
}

export async function verifyRegistration(
  bindKey: string,
  response: unknown,
  deviceName: string
): Promise<{ ok: true; passkeyId: string } | { ok: false; reason: string }> {
  if (!isWebAuthnPasskeyEnabled()) return { ok: false, reason: "disabled" };
  const rp = getWebAuthnRpSettings()!;

  const body = response as { response?: { clientDataJSON?: string }; id?: string };
  if (!body?.response?.clientDataJSON) return { ok: false, reason: "invalid" };

  const clientData = JSON.parse(
    Buffer.from(body.response.clientDataJSON, "base64url").toString("utf8")
  ) as { challenge?: string };
  const challenge = clientData.challenge;
  if (!challenge) return { ok: false, reason: "invalid" };

  const consumed = await consumeWebAuthnChallenge({
    challenge,
    purpose: "registration",
    bindKey
  });
  if (!consumed.ok) return { ok: false, reason: consumed.reason };

  let verification: VerifiedRegistrationResponse;
  try {
    verification = await verifyRegistrationResponse({
      response: body as Parameters<typeof verifyRegistrationResponse>[0]["response"],
      expectedChallenge: challenge,
      expectedOrigin: rp.expectedOrigins,
      expectedRPID: rp.rpID,
      requireUserVerification: true
    });
  } catch {
    return { ok: false, reason: "verify_failed" };
  }

  if (!verification.verified || !verification.registrationInfo) {
    return { ok: false, reason: "verify_failed" };
  }

  const { credential, credentialDeviceType, credentialBackedUp } = verification.registrationInfo;
  const credentialId = credential.id;
  const existing = await getPasskeyByCredentialId(credentialId);
  if (existing) return { ok: false, reason: "duplicate" };

  const transports =
    credential.transports && credential.transports.length > 0
      ? JSON.stringify(credential.transports)
      : null;

  const passkey = await createAdminPasskey({
    credentialId,
    publicKey: isoBase64URL.fromBuffer(credential.publicKey),
    counter: credential.counter,
    transports,
    deviceName: sanitizePasskeyDeviceName(
      deviceName.trim() || `Passkey (${credentialDeviceType}${credentialBackedUp ? ", synced" : ""})`
    )
  });

  return { ok: true, passkeyId: passkey.id };
}

export async function createAuthenticationOptions(
  bindKey: string,
  purpose: WebAuthnChallengePurpose = "authentication"
) {
  if (!isWebAuthnPasskeyEnabled()) throw new Error("Passkeys are not configured");
  const rp = getWebAuthnRpSettings()!;

  const passkeys = await listAdminPasskeys();
  const allowCredentials =
    purpose === "authentication"
      ? []
      : passkeys.map((p) => ({
          id: p.credentialId,
          transports: p.transports
            ? (JSON.parse(p.transports) as AuthenticatorTransportFuture[])
            : undefined
        }));

  const options = await generateAuthenticationOptions({
    rpID: rp.rpID,
    userVerification: "required",
    allowCredentials: allowCredentials.map((c) => ({ id: c.id, transports: c.transports }))
  });

  await createWebAuthnChallengeRecord({
    challenge: options.challenge,
    purpose,
    bindKey
  });

  return options;
}

export async function verifyAuthentication(
  bindKey: string,
  response: unknown,
  purpose: WebAuthnChallengePurpose = "authentication"
): Promise<
  | { ok: true; passkeyId: string }
  | { ok: false; reason: string }
> {
  if (!isWebAuthnPasskeyEnabled()) return { ok: false, reason: "disabled" };
  const rp = getWebAuthnRpSettings()!;

  const body = response as { id?: string; response?: { clientDataJSON?: string } };
  if (!body?.id || !body.response?.clientDataJSON) return { ok: false, reason: "invalid" };

  const clientData = JSON.parse(
    Buffer.from(body.response.clientDataJSON, "base64url").toString("utf8")
  ) as { challenge?: string };
  const challenge = clientData.challenge;
  if (!challenge) return { ok: false, reason: "invalid" };

  const consumed = await consumeWebAuthnChallenge({
    challenge,
    purpose,
    bindKey
  });
  if (!consumed.ok) return { ok: false, reason: consumed.reason };

  const passkey = await getPasskeyByCredentialId(body.id);
  if (!passkey) return { ok: false, reason: "unknown_credential" };

  let verification: VerifiedAuthenticationResponse;
  try {
    verification = await verifyAuthenticationResponse({
      response: body as Parameters<typeof verifyAuthenticationResponse>[0]["response"],
      expectedChallenge: challenge,
      expectedOrigin: rp.expectedOrigins,
      expectedRPID: rp.rpID,
      requireUserVerification: true,
      credential: {
        id: passkey.credentialId,
        publicKey: isoBase64URL.toBuffer(passkey.publicKey),
        counter: Number(passkey.counter),
        transports: passkey.transports
          ? (JSON.parse(passkey.transports) as AuthenticatorTransportFuture[])
          : undefined
      }
    });
  } catch {
    return { ok: false, reason: "verify_failed" };
  }

  if (!verification.verified) return { ok: false, reason: "verify_failed" };

  const newCounter = verification.authenticationInfo.newCounter;
  const counterUpdate = await updatePasskeyCounter(passkey.id, newCounter);
  if (!counterUpdate.ok) return { ok: false, reason: counterUpdate.reason };

  return { ok: true, passkeyId: passkey.id };
}