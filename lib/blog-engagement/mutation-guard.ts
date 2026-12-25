import { cookies, headers } from "next/headers";
import { ENGAGEMENT_CSRF_COOKIE, ENGAGEMENT_CSRF_HEADER } from "@/lib/security/csrf-constants";
import { validateEngagementCsrf } from "@/lib/security/csrf";
import { assertMutationOriginFromHeaders } from "@/lib/security/origin";

export function assertEngagementMutation(): { ok: true } | { ok: false; status: number; error: string } {
  const headerList = headers();
  const origin = assertMutationOriginFromHeaders(headerList);
  if (!origin.ok) {
    return { ok: false, status: origin.status, error: "Forbidden." };
  }

  const cookieStore = cookies();
  const cookie = cookieStore.get(ENGAGEMENT_CSRF_COOKIE)?.value;
  const header = headerList.get(ENGAGEMENT_CSRF_HEADER);
  if (!validateEngagementCsrf(cookie, header)) {
    return { ok: false, status: 403, error: "Invalid CSRF token." };
  }

  return { ok: true };
}