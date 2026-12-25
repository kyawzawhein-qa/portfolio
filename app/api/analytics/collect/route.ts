import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { recordPageview } from "@/lib/analytics/record";
import { rollupAndPurge } from "@/lib/analytics/aggregate";
import { parseCollectBody } from "@/lib/analytics/validate";
import { rateLimitAnalytics } from "@/lib/analytics/rate-limit";

export const dynamic = "force-dynamic";

const ROLLUP_CHANCE = 0.02;

export async function POST(request: Request) {
  const headerList = headers();
  const limited = rateLimitAnalytics(headerList);
  if (!limited.ok) {
    return NextResponse.json(
      { ok: false, reason: "rate_limited" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 8192) {
      return NextResponse.json({ ok: false, reason: "payload_too_large" }, { status: 413 });
    }
    body = raw ? JSON.parse(raw) : null;
  } catch {
    return NextResponse.json({ ok: false, reason: "invalid_json" }, { status: 400 });
  }

  const parsed = parseCollectBody(body);
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, reason: parsed.reason }, { status: 400 });
  }

  const result = await recordPageview(headerList, parsed.data);

  if (Math.random() < ROLLUP_CHANCE) {
    rollupAndPurge().catch(() => {});
  }

  if (!result.ok) {
    return NextResponse.json({ ok: false, reason: result.reason });
  }

  return NextResponse.json({ ok: true, viewId: result.viewId });
}