import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";

export class UnauthorizedError extends Error {
  constructor(message = "Unauthorized") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends Error {
  constructor(message = "Forbidden") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export async function getAdminSession() {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "admin") {
    return null;
  }
  return session;
}

/** Admin pages — redirects unauthenticated or non-admin visitors to login. */
export async function requireAdmin() {
  const session = await getAdminSession();
  if (!session) redirect("/login");
  return session;
}

/** Server actions — rejects callers without an admin session. */
export async function requireAdminAction() {
  const session = await getAdminSession();
  if (!session) throw new UnauthorizedError();
  return session;
}

/** Route handlers — throws UnauthorizedError (401) or ForbiddenError (403). */
export async function requireAdminApi() {
  const session = await getServerSession(authOptions);
  if (!session) throw new UnauthorizedError();
  if (!session.user || session.user.role !== "admin") throw new ForbiddenError();
  return session;
}

export function httpStatusForAdminError(err: unknown): number {
  if (err instanceof ForbiddenError) return 403;
  if (err instanceof UnauthorizedError) return 401;
  return 401;
}