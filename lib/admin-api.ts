import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";

export async function requireAdminApi() {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "admin") {
    return { session: null as null, error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  return { session, error: null as null };
}

/** Role-checked read guard for `/api/admin/analytics/*` (GET-only, no mutations). */
export async function requireAdminAnalyticsApi() {
  return requireAdminApi();
}

/** Reject non-GET methods on read-only admin analytics APIs (no IDOR surface). */
export function adminAnalyticsGetOnly(method: string): NextResponse | null {
  if (method !== "GET") {
    return NextResponse.json({ error: "Method not allowed" }, { status: 405 });
  }
  return null;
}