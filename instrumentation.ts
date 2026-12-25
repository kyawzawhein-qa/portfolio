export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NODE_ENV !== "production") return;

  const { getAuthConfigIssues } = await import("@/lib/auth-secrets");
  const issues = getAuthConfigIssues();
  if (issues.length === 0) return;

  const summary = issues.map((i) => i.message).join(" ");
  throw new Error(`[auth] Refusing to start in production with invalid auth configuration: ${summary}`);
}