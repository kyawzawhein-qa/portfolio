"use client";

import { FormEvent, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { adminField, adminPrimaryBtn } from "@/lib/admin-ui";

export function LoginForm() {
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

    setLoading(false);
    if (result?.error) {
      setError("Invalid username or password.");
      return;
    }

    router.push("/admin");
    router.refresh();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="glass-card mx-auto w-full max-w-md space-y-4 p-6"
    >
      <h1 className="text-xl font-semibold">Admin Login</h1>
      <p className="text-sm text-muted-foreground">
        Login to manage portfolio content.
      </p>
      <div className="space-y-2">
        <label className="text-sm text-foreground/85" htmlFor="email">
        Username
        </label>
        <input
          id="email"
          name="email"
          type="text"
          required
          className={adminField}
        />
      </div>
      <div className="space-y-2">
        <label className="text-sm text-foreground/85" htmlFor="password">
          Password
        </label>
        <input id="password" name="password" type="password" required className={adminField} />
      </div>
      {error ? <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p> : null}
      <button type="submit" disabled={loading} className={`w-full ${adminPrimaryBtn}`}>
        {loading ? "Signing in..." : "Sign In"}
      </button>
    </form>
  );
}
