import { getServerSession } from "next-auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { assertAdminMutationCsrf } from "@/lib/csrf";

export class UnauthorizedError extends Error {
  constructor(message = "Unauthorized") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

/** Use in admin pages — redirects unauthenticated visitors to login. */
export async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");
  return session;
}

/** Use in server actions — rejects unauthenticated callers. */
export async function requireAdminAction() {
  const session = await getServerSession(authOptions);
  if (!session) throw new UnauthorizedError();
  return session;
}

function assertSameOriginForMutation() {
  const h = headers();
  const origin = h.get("origin");
  const referer = h.get("referer");
  const allowed = new Set<string>();
  for (const base of [process.env.NEXTAUTH_URL, process.env.NEXT_PUBLIC_SITE_URL]) {
    if (!base) continue;
    try {
      allowed.add(new URL(base).origin);
    } catch {
      /* ignore */
    }
  }
  if (process.env.NODE_ENV !== "production") {
    allowed.add("http://127.0.0.1:3100");
    allowed.add("http://localhost:3000");
    allowed.add("http://127.0.0.1:3000");
  }
  if (origin && allowed.has(origin)) return;
  if (referer) {
    try {
      if (allowed.has(new URL(referer).origin)) return;
    } catch {
      /* ignore */
    }
  }
  throw new UnauthorizedError("Invalid origin");
}

/** Auth + CSRF / same-origin for admin write operations (server actions & POST APIs). */
export async function requireAdminMutation() {
  const session = await requireAdminAction();
  if (session.user?.role !== "admin") {
    throw new UnauthorizedError();
  }
  const h = headers();
  if (h.get("next-action")) {
    assertSameOriginForMutation();
  } else {
    try {
      assertAdminMutationCsrf();
    } catch {
      throw new UnauthorizedError("CSRF validation failed");
    }
  }
  return session;
}
