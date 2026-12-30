"use client";

import { startAuthentication, startRegistration } from "@simplewebauthn/browser";
import type {
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON
} from "@simplewebauthn/types";

async function postJson<T>(url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: body ? JSON.stringify(body) : undefined
  });
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data;
}

export async function authenticateWithPasskeyLogin(): Promise<string> {
  const options = await postJson<PublicKeyCredentialRequestOptionsJSON>(
    "/api/admin/webauthn/authentication/options"
  );
  const credential = await startAuthentication({ optionsJSON: options });
  const { loginToken } = await postJson<{ loginToken: string }>(
    "/api/admin/webauthn/authentication/verify",
    { credential }
  );
  return loginToken;
}

export async function registerPasskey(deviceName: string): Promise<void> {
  const options = await postJson<PublicKeyCredentialCreationOptionsJSON>(
    "/api/admin/webauthn/registration/options"
  );
  const credential = await startRegistration({ optionsJSON: options });
  await postJson("/api/admin/webauthn/registration/verify", { credential, deviceName });
}

export async function reauthenticateWithPasskey(): Promise<void> {
  const options = await postJson<PublicKeyCredentialRequestOptionsJSON>(
    "/api/admin/webauthn/reauthentication/options"
  );
  const credential = await startAuthentication({ optionsJSON: options });
  await postJson("/api/admin/webauthn/reauthentication/verify", { credential });
}

export async function reauthenticateWithPassword(password: string): Promise<void> {
  await postJson("/api/admin/security/reauth/password", { password });
}