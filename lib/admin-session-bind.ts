import { getToken } from "next-auth/jwt";
import type { NextRequest } from "next/server";
import { cookies, headers } from "next/headers";
import { resolveAuthSigningSecret } from "@/lib/auth-secrets";

function bindKeyFromJwtPayload(token: Record<string, unknown> | null): string | null {
  if (!token) return null;
  const jti = token.jti;
  if (typeof jti === "string" && jti.length > 0) return `jti:${jti}`;
  const sub = token.sub;
  if (typeof sub === "string" && sub.length > 0) return `sub:${sub}`;
  return null;
}

export async function getAdminReauthBindKeyFromRequest(request: Request): Promise<string | null> {
  const secret = resolveAuthSigningSecret();
  const token = await getToken({
    req: request as unknown as NextRequest,
    secret
  });
  return bindKeyFromJwtPayload(token as Record<string, unknown> | null);
}

export async function getAdminReauthBindKeyFromServerCookies(): Promise<string | null> {
  const secret = resolveAuthSigningSecret();
  const cookieStore = cookies();
  const headerStore = headers();
  const token = await getToken({
    req: {
      headers: headerStore,
      cookies: cookieStore
    } as unknown as NextRequest,
    secret
  });
  return bindKeyFromJwtPayload(token as Record<string, unknown> | null);
}