import { NextResponse } from "next/server";
import { getClientIpFromHeaders } from "@/lib/client-ip";
import { CsrfOriginError } from "@/lib/admin-csrf";
import { ForbiddenError, UnauthorizedError, httpStatusForAdminError } from "@/lib/requireAdmin";

export function clientIpFromRequest(request: Request): string {
  return getClientIpFromHeaders(request.headers) ?? "unknown";
}

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export function handleAdminRouteError(err: unknown) {
  if (err instanceof CsrfOriginError) return jsonError("Forbidden", 403);
  if (err instanceof UnauthorizedError) return jsonError("Unauthorized", 401);
  if (err instanceof ForbiddenError) return jsonError("Forbidden", 403);
  return jsonError("Internal error", 500);
}

export function adminHttpStatus(err: unknown): number {
  return httpStatusForAdminError(err);
}