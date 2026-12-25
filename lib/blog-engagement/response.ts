import { NextResponse } from "next/server";
import { attachEngagementVisitorCookie } from "@/lib/blog-engagement/cookies";
import type { EngagementContext } from "@/lib/blog-engagement/api-context";
import { attachEngagementCsrfCookie, createEngagementCsrfToken } from "@/lib/security/csrf";

type OkContext = Extract<EngagementContext, { ok: true }>;

export function engagementJson(ctx: OkContext, payload: Record<string, unknown>, status = 200): NextResponse {
  const csrfToken = createEngagementCsrfToken();
  const response = NextResponse.json({ ...payload, csrfToken }, { status });
  attachEngagementCsrfCookie(response, csrfToken);
  attachEngagementVisitorCookie(response, ctx.shouldSetVisitorCookie, ctx.hadVisitorCookie);
  return response;
}