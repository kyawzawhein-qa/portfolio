import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { getClientIpFromHeaders } from "@/lib/client-ip";
import { CsrfOriginError } from "@/lib/admin-csrf";
import { InvalidJsonBodyError } from "@/lib/admin-json-body";
import { ForbiddenError, UnauthorizedError, httpStatusForAdminError } from "@/lib/requireAdmin";

export function clientIpFromRequest(request: Request): string {
  return getClientIpFromHeaders(request.headers) ?? "unknown";
}

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export function handleAdminRouteError(err: unknown) {
  if (err instanceof InvalidJsonBodyError) return jsonError(err.message, 400);
  if (err instanceof CsrfOriginError) return jsonError("Forbidden", 403);
  if (err instanceof UnauthorizedError) return jsonError("Unauthorized", 401);
  if (err instanceof ForbiddenError) return jsonError("Forbidden", 403);
  return jsonError("Internal error", 500);
}

export function adminHttpStatus(err: unknown): number {
  return httpStatusForAdminError(err);
}

export async function requireAdminApiSession() {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "admin") {
    return { session: null as null, error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  return { session, error: null as null };
}

/** Role-checked read guard for `/api/admin/analytics/*` (GET-only, no mutations). */
export async function requireAdminAnalyticsApi() {
  return requireAdminApiSession();
}

/** Reject non-GET methods on read-only admin analytics APIs (no IDOR surface). */
export function adminAnalyticsGetOnly(method: string): NextResponse | null {
  if (method !== "GET") {
    return NextResponse.json({ error: "Method not allowed" }, { status: 405 });
  }
  return null;
}