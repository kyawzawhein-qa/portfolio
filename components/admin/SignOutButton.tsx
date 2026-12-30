"use client";

import { signOut } from "next-auth/react";

export function SignOutButton() {
  return (
    <button
      type="button"
      onClick={async () => {
        await fetch("/api/admin/security/reauth/clear", { method: "POST", credentials: "same-origin" });
        await signOut({ callbackUrl: "/login" });
      }}
      className="rounded-lg border border-border px-4 py-2 text-sm text-foreground transition hover:border-accent/50 hover:text-accent"
    >
      Sign Out
    </button>
  );
}

