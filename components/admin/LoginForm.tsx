"use client";

import { FormEvent, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { PasskeyLoginButton } from "@/components/admin/PasskeyLoginButton";
import { reauthenticateWithPassword } from "@/lib/passkey-client";

type Props = {
  adminEmail: string;
  passkeyLoginEnabled: boolean;
  passwordLoginEnabled: boolean;
};

export function LoginForm({ adminEmail, passkeyLoginEnabled, passwordLoginEnabled }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") || "");
    const password = String(form.get("password") || "");

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false
    });

    if (result?.error) {
      setLoading(false);
      setError("Invalid username or password.");
      return;
    }

    try {
      await reauthenticateWithPassword(password);
    } catch {
      /* re-auth cookie is best-effort after password login */
    }

    setLoading(false);
    router.push("/admin");
    router.refresh();
  }

  const showDivider = passkeyLoginEnabled && passwordLoginEnabled;

  return (
    <div className="glass-card mx-auto w-full max-w-md space-y-4 p-6">
      <h1 className="text-xl font-semibold">Admin Login</h1>
      <p className="text-sm text-slate-400">Login to manage portfolio content.</p>

      {passkeyLoginEnabled ? <PasskeyLoginButton adminEmail={adminEmail} /> : null}

      {showDivider ? (
        <div className="flex items-center gap-3 text-xs text-slate-500">
          <div className="h-px flex-1 bg-slate-800" />
          <span>or use password</span>
          <div className="h-px flex-1 bg-slate-800" />
        </div>
      ) : null}

      {passwordLoginEnabled ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm text-slate-300" htmlFor="email">
              Username
            </label>
            <input
              id="email"
              name="email"
              type="text"
              required
              defaultValue={adminEmail}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none ring-cyan-400 focus:ring"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-slate-300" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none ring-cyan-400 focus:ring"
            />
          </div>
          {error ? <p className="text-sm text-rose-400">{error}</p> : null}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-cyan-500 px-3 py-2 text-sm font-medium text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      ) : null}

      {!passkeyLoginEnabled && !passwordLoginEnabled ? (
        <p className="text-sm text-rose-400">Admin sign-in is not configured.</p>
      ) : null}
    </div>
  );
}