"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { authenticateWithPasskeyLogin } from "@/lib/passkey-client";
import { adminSecondaryBtn } from "@/lib/admin-ui";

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
      await fetch("/api/admin/security/reauth/sync", { method: "POST", credentials: "same-origin" });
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
        className={`w-full ${adminSecondaryBtn}`}
      >
        {loading ? "Waiting for device…" : "Unlock with Face ID / passkey"}
      </button>
      {error ? <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p> : null}
    </div>
  );
}