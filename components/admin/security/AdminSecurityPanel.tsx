"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { registerPasskey, reauthenticateWithPasskey, reauthenticateWithPassword } from "@/lib/passkey-client";
import {
  adminDangerBtn,
  adminField,
  adminFieldLabel,
  adminGhostBtn,
  adminMuted,
  adminPrimaryBtn,
  adminSecondaryBtn,
  adminSectionTitle
} from "@/lib/admin-ui";

type PasskeyRow = {
  id: string;
  deviceName: string;
  createdAt: string;
  lastUsedAt: string | null;
};

type Settings = {
  allowPasswordLogin: boolean;
  passkeyCount: number;
  passkeysEnabled: boolean;
  passwordLoginForceEnabled: boolean;
  canDisablePasswordLogin: boolean;
};

export function AdminSecurityPanel() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [passkeys, setPasskeys] = useState<PasskeyRow[]>([]);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [reauthOpen, setReauthOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => Promise<void>) | null>(null);
  const [deviceName, setDeviceName] = useState("My device");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    const [settingsRes, passkeysRes] = await Promise.all([
      fetch("/api/admin/security/settings"),
      fetch("/api/admin/security/passkeys")
    ]);
    if (!settingsRes.ok || !passkeysRes.ok) throw new Error("Failed to load security settings");
    const settingsJson = (await settingsRes.json()) as Settings;
    const passkeysJson = (await passkeysRes.json()) as { passkeys: PasskeyRow[] };
    setSettings(settingsJson);
    setPasskeys(passkeysJson.passkeys);
  }, []);

  useEffect(() => {
    load().catch(() => setError("Could not load security settings."));
  }, [load]);

  function requestReauth(action: () => Promise<void>) {
    setPendingAction(() => action);
    setReauthOpen(true);
    setError("");
    setInfo("");
  }

  async function runWithReauth(action: () => Promise<void>) {
    try {
      setLoading(true);
      await action();
      setReauthOpen(false);
      setPendingAction(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleReauthPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") || "");
    if (!pendingAction) return;
    await runWithReauth(async () => {
      await reauthenticateWithPassword(password);
      await pendingAction();
    });
  }

  async function handleReauthPasskey() {
    if (!pendingAction) return;
    await runWithReauth(async () => {
      await reauthenticateWithPasskey();
      await pendingAction();
    });
  }

  async function addPasskey() {
    requestReauth(async () => {
      await registerPasskey(deviceName.trim() || "Passkey");
      setInfo("Passkey added.");
    });
  }

  async function renamePasskey(id: string, name: string) {
    requestReauth(async () => {
      const res = await fetch(`/api/admin/security/passkeys/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceName: name })
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error || "Rename failed");
      }
      setInfo("Passkey renamed.");
    });
  }

  async function deletePasskey(id: string) {
    requestReauth(async () => {
      const res = await fetch(`/api/admin/security/passkeys/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error || "Delete failed");
      }
      setInfo("Passkey removed.");
    });
  }

  async function togglePasswordLogin(allow: boolean) {
    requestReauth(async () => {
      const res = await fetch("/api/admin/security/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ allowPasswordLogin: allow })
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error || "Update failed");
      }
      setInfo(allow ? "Password login enabled." : "Password login disabled.");
    });
  }

  if (!settings) {
    return <p className={adminMuted}>Loading security settings…</p>;
  }

  return (
    <div className="space-y-6">
      {error ? <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p> : null}
      {info ? <p className="text-sm text-accent">{info}</p> : null}

      <section className="glass-card space-y-4 p-6">
        <h2 className={adminSectionTitle}>Passkeys</h2>
        <p className={adminMuted}>
          Use Face ID, Touch ID, or Windows Hello on this device. Biometrics never leave your phone or laptop.
        </p>
        {!settings.passkeysEnabled ? (
          <p className="text-sm text-amber-800 dark:text-amber-300">
            Passkeys are disabled until WEBAUTHN_RP_ID and WEBAUTHN_ORIGINS are set in production.
          </p>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <label className="flex-1 space-y-1">
              <span className={adminFieldLabel}>Device label</span>
              <input value={deviceName} onChange={(e) => setDeviceName(e.target.value)} className={adminField} />
            </label>
            <button type="button" disabled={loading} onClick={() => addPasskey()} className={adminPrimaryBtn}>
              Add passkey
            </button>
          </div>
        )}

        <ul className="divide-y divide-border rounded-lg border border-border">
          {passkeys.length === 0 ? (
            <li className={`p-4 ${adminMuted}`}>No passkeys yet.</li>
          ) : (
            passkeys.map((p) => (
              <li
                key={p.id}
                className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-medium text-foreground">{p.deviceName}</p>
                  <p className="text-xs text-muted-foreground">
                    Added {new Date(p.createdAt).toLocaleString()}
                    {p.lastUsedAt ? ` · Last used ${new Date(p.lastUsedAt).toLocaleString()}` : ""}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className={`${adminGhostBtn} px-2 py-1 text-xs`}
                    onClick={() => {
                      const name = window.prompt("New name", p.deviceName);
                      if (name) renamePasskey(p.id, name);
                    }}
                  >
                    Rename
                  </button>
                  <button
                    type="button"
                    className={`${adminDangerBtn} px-2 py-1 text-xs`}
                    onClick={() => deletePasskey(p.id)}
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))
          )}
        </ul>
      </section>

      <section className="glass-card space-y-3 p-6">
        <h2 className={adminSectionTitle}>Password login</h2>
        <p className={adminMuted}>
          When disabled, only passkeys can unlock the admin panel. Set{" "}
          <code className="text-accent">ADMIN_PASSWORD_LOGIN_FORCE_ENABLE=true</code> on the server to recover access if
          you are locked out.
        </p>
        {settings.passwordLoginForceEnabled ? (
          <p className="text-sm text-amber-800 dark:text-amber-300">
            Break-glass env override is active — password login is always allowed.
          </p>
        ) : null}
        <label className="flex cursor-pointer items-center gap-3 text-sm text-foreground">
          <input
            type="checkbox"
            checked={settings.allowPasswordLogin}
            disabled={!settings.allowPasswordLogin && !settings.canDisablePasswordLogin}
            onChange={(e) => togglePasswordLogin(e.target.checked)}
            className="h-4 w-4 accent-accent"
          />
          Allow password login on the sign-in page
        </label>
      </section>

      {reauthOpen ? (
        <div className="glass-card space-y-3 border border-accent/30 p-6">
          <h3 className="font-medium text-foreground">Confirm it&apos;s you</h3>
          <p className={adminMuted}>Re-authenticate with a passkey or your password (valid for 5 minutes).</p>
          <form onSubmit={handleReauthPassword} className="flex flex-col gap-2 sm:flex-row">
            <input
              name="password"
              type="password"
              required
              placeholder="Password"
              className={`flex-1 ${adminField}`}
            />
            <button type="submit" disabled={loading} className={adminGhostBtn}>
              Confirm password
            </button>
          </form>
          {settings.passkeysEnabled && passkeys.length > 0 ? (
            <button
              type="button"
              disabled={loading}
              onClick={handleReauthPasskey}
              className={`w-full ${adminSecondaryBtn}`}
            >
              Confirm with passkey
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}