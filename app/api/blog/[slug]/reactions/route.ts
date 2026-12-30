import { NextResponse } from "next/server";
import { buildEngagementContext } from "@/lib/blog-engagement/api-context";
import {
  checkPersistedRateLimit,
  COMMENT_RATE_GLOBAL,
  REACTION_RATE
} from "@/lib/blog-engagement/db-rate-limit";
import { assertEngagementMutation } from "@/lib/blog-engagement/mutation-guard";
import { engagementJson } from "@/lib/blog-engagement/response";
import { getReactionSummary, upsertReaction } from "@/lib/blog-engagement/reactions";
import { parseReactionKey } from "@/lib/blog-engagement/schema";
import { sanitizeLogValue } from "@/lib/security/log-safe";

export const dynamic = "force-dynamic";

type RouteContext = { params: { slug: string } };

export async function GET(_request: Request, context: RouteContext) {
  const ctx = await buildEngagementContext(context.params.slug);
  if (!ctx.ok) return NextResponse.json({ error: ctx.error }, { status: ctx.status });

  const summary = await getReactionSummary(ctx.postSlug, ctx.visitorId);
  return engagementJson(ctx, { ...summary });
}

export async function POST(request: Request, context: RouteContext) {
  const ctx = await buildEngagementContext(context.params.slug);
  if (!ctx.ok) return NextResponse.json({ error: ctx.error }, { status: ctx.status });

  const mutation = assertEngagementMutation();
  if (!mutation.ok) return NextResponse.json({ error: mutation.error }, { status: mutation.status });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const emojiParsed = parseReactionKey(
    typeof body === "object" && body && "emoji" in body ? (body as { emoji: unknown }).emoji : null
  );
  if (!emojiParsed.ok) {
    return NextResponse.json({ error: emojiParsed.error }, { status: 400 });
  }

  for (const key of [
    `reaction:visitor:${ctx.visitorId}:${ctx.postSlug}`,
    `reaction:ip:${ctx.ipRateKey}:${ctx.postSlug}`,
    `reaction:global:${ctx.ipRateKey}`
  ]) {
    const rate = await checkPersistedRateLimit(key, REACTION_RATE);
    if (!rate.ok) {
      console.warn(`rate_limit reaction slug=${sanitizeLogValue(ctx.postSlug)}`);
      return NextResponse.json({ error: "Too many reactions. Try again later." }, { status: 429 });
    }
  }

  // Prevent global spam via separate tighter bucket on shared IP
  const globalRate = await checkPersistedRateLimit(`engagement:global:${ctx.ipRateKey}`, COMMENT_RATE_GLOBAL);
  if (!globalRate.ok) {
    return NextResponse.json({ error: "Too many requests. Try again later." }, { status: 429 });
  }

  await upsertReaction(ctx.postSlug, ctx.visitorId, emojiParsed.value);
  const summary = await getReactionSummary(ctx.postSlug, ctx.visitorId);
  return engagementJson(ctx, { ...summary });
}