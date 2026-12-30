"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { authenticateWithPasskeyLogin } from "@/lib/passkey-client";

type Props = {
  adminEmail: string;
};

export function PasskeyLoginButton({ adminEmail }: Props) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handlePasskeyLogin() {
    setError("");
    setLoading(true);
    try {
      const loginToken = await authenticateWithPasskeyLogin();
      const result = await signIn("credentials", {
        email: adminEmail,
        password: "",
        passkeyLoginToken: loginToken,
        redirect: false
      });
      if (result?.error) {
        setError("Passkey sign-in failed. Try again or use your password.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Passkey sign-in failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handlePasskeyLogin}
        disabled={loading}
        className="w-full rounded-lg border border-cyan-500/40 bg-slate-950/80 px-3 py-2 text-sm font-medium text-cyan-200 transition hover:border-cyan-400 hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "Waiting for device…" : "Unlock with Face ID / passkey"}
      </button>
      {error ? <p className="text-sm text-rose-400">{error}</p> : null}
    </div>
  );
}