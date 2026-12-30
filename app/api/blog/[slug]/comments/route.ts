import { NextResponse } from "next/server";
import { buildEngagementContext } from "@/lib/blog-engagement/api-context";
import { BLOG_COMMENT_MIN_FORM_MS } from "@/lib/blog-engagement/constants";
import { createPendingComment, listApprovedComments } from "@/lib/blog-engagement/comments";
import {
  checkPersistedRateLimit,
  COMMENT_RATE_GLOBAL,
  COMMENT_RATE_PER_POST
} from "@/lib/blog-engagement/db-rate-limit";
import { assertEngagementMutation } from "@/lib/blog-engagement/mutation-guard";
import { engagementJson } from "@/lib/blog-engagement/response";
import {
  parseCommentBody,
  parseCommentName,
  parseFormStartedAt,
  parseHoneypot,
  parseTurnstileToken
} from "@/lib/blog-engagement/schema";
import { verifyTurnstileToken } from "@/lib/blog-engagement/turnstile";
import { sanitizeLogValue } from "@/lib/security/log-safe";

export const dynamic = "force-dynamic";

type RouteContext = { params: { slug: string } };

export async function GET(_request: Request, context: RouteContext) {
  const ctx = await buildEngagementContext(context.params.slug);
  if (!ctx.ok) return NextResponse.json({ error: ctx.error }, { status: ctx.status });

  const comments = await listApprovedComments(ctx.postSlug);
  return engagementJson(ctx, { comments });
}

export async function POST(request: Request, context: RouteContext) {
  const ctx = await buildEngagementContext(context.params.slug);
  if (!ctx.ok) return NextResponse.json({ error: ctx.error }, { status: ctx.status });

  const mutation = assertEngagementMutation();
  if (!mutation.ok) return NextResponse.json({ error: mutation.error }, { status: mutation.status });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (body.website !== undefined && body.website !== null && body.website !== "") {
    if (typeof body.website !== "string" || body.website.trim().length > 0) {
      return engagementJson(ctx, { ok: true, pending: true });
    }
  }
  const honeypot = parseHoneypot(body.website);
  if (!honeypot.ok) return NextResponse.json({ error: honeypot.error }, { status: 400 });

  const started = parseFormStartedAt(body.formStartedAt);
  if (!started.ok || Date.now() - started.value < BLOG_COMMENT_MIN_FORM_MS) {
    return NextResponse.json({ error: "Please wait before submitting." }, { status: 400 });
  }

  const nameParsed = parseCommentName(body.name);
  const commentParsed = parseCommentBody(body.comment);
  const tokenParsed = parseTurnstileToken(body.turnstileToken);

  if (!nameParsed.ok) return NextResponse.json({ error: nameParsed.error }, { status: 400 });
  if (!commentParsed.ok) return NextResponse.json({ error: commentParsed.error }, { status: 400 });
  if (!tokenParsed.ok) return NextResponse.json({ error: tokenParsed.error }, { status: 400 });

  for (const key of [
    `comment:visitor:${ctx.visitorId}:${ctx.postSlug}`,
    `comment:ip:${ctx.ipRateKey}:${ctx.postSlug}`,
    `comment:global:${ctx.ipRateKey}`
  ]) {
    const rate = await checkPersistedRateLimit(
      key,
      key.startsWith("comment:global") ? COMMENT_RATE_GLOBAL : COMMENT_RATE_PER_POST
    );
    if (!rate.ok) {
      console.warn(`rate_limit comment slug=${sanitizeLogValue(ctx.postSlug)}`);
      return NextResponse.json({ error: "Too many comments. Try again later." }, { status: 429 });
    }
  }

  const turnstileOk = await verifyTurnstileToken(tokenParsed.value, ctx.ip);
  if (!turnstileOk) {
    return NextResponse.json({ error: "Verification failed. Please try again." }, { status: 400 });
  }

  const result = await createPendingComment({
    postSlug: ctx.postSlug,
    authorName: nameParsed.value,
    body: commentParsed.value,
    visitorId: ctx.visitorId
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return engagementJson(ctx, { ok: true, pending: true, id: result.publicId });
}