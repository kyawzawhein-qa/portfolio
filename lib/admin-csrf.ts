import { resolveWebAuthnOrigins } from "@/lib/webauthn-config";

export class CsrfOriginError extends Error {
  constructor(message = "Invalid origin") {
    super(message);
    this.name = "CsrfOriginError";
  }
}

function originFromReferer(referer: string | null): string | null {
  if (!referer) return null;
  try {
    return new URL(referer).origin;
  } catch {
    return null;
  }
}

/** Reject cross-site JSON mutations when Origin/Referer does not match configured site origins. */
export function assertValidMutationOrigin(
  request: Request,
  env: NodeJS.ProcessEnv = process.env
): void {
  const allowed = new Set(resolveWebAuthnOrigins(env));
  const nextAuthUrl = (env.NEXTAUTH_URL || "").trim();
  if (nextAuthUrl) {
    try {
      allowed.add(new URL(nextAuthUrl).origin);
    } catch {
      /* ignore */
    }
  }
  const siteUrl = (env.NEXT_PUBLIC_SITE_URL || "").trim();
  if (siteUrl) {
    try {
      allowed.add(new URL(siteUrl).origin);
    } catch {
      /* ignore */
    }
  }

  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  if (!origin && !referer) {
    throw new CsrfOriginError();
  }

  if (origin) {
    if (!allowed.has(origin)) throw new CsrfOriginError();
    return;
  }

  const fromReferer = originFromReferer(referer);
  if (!fromReferer || !allowed.has(fromReferer)) {
    throw new CsrfOriginError();
  }
}