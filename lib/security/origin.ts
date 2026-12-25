import { headers } from "next/headers";

function allowedOrigins(): string[] {
  const raw = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.NEXTAUTH_URL,
    process.env.CI === "true" ? "http://127.0.0.1:3100" : null,
    process.env.CI === "true" ? "http://localhost:3100" : null
  ];
  const origins = new Set<string>();
  for (const value of raw) {
    if (!value?.trim()) continue;
    try {
      origins.add(new URL(value.trim().replace(/\/$/, "")).origin);
    } catch {
      /* ignore invalid */
    }
  }
  return [...origins];
}

export function isAllowedMutationOrigin(headerList: Headers): boolean {
  const allowed = allowedOrigins();
  if (allowed.length === 0) return false;

  const origin = headerList.get("origin")?.trim();
  if (origin) return allowed.includes(origin);

  const referer = headerList.get("referer")?.trim();
  if (referer) {
    try {
      return allowed.includes(new URL(referer).origin);
    } catch {
      return false;
    }
  }

  return false;
}

export function assertMutationOriginFromHeaders(headerList: Headers): { ok: true } | { ok: false; status: number } {
  if (!isAllowedMutationOrigin(headerList)) {
    return { ok: false, status: 403 };
  }
  return { ok: true };
}

/** Server Actions / RSC mutations */
export function assertMutationOrigin(): void {
  const headerList = headers();
  const result = assertMutationOriginFromHeaders(headerList);
  if (!result.ok) {
    throw new Error("Invalid origin.");
  }
}