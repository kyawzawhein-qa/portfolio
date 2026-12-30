import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { updatePageviewDuration } from "@/lib/analytics/record";
import { parseBeaconBody } from "@/lib/analytics/validate";
import { rateLimitAnalytics } from "@/lib/analytics/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const headerList = headers();
  const limited = await rateLimitAnalytics(headerList);
  if (!limited.ok) {
    return NextResponse.json(
      { ok: false, reason: "rate_limited" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 2048) {
      return NextResponse.json({ ok: false, reason: "payload_too_large" }, { status: 413 });
    }
    body = raw ? JSON.parse(raw) : null;
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const parsed = parseBeaconBody(body);
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, reason: parsed.reason }, { status: 400 });
  }

  const result = await updatePageviewDuration(headerList, parsed.data);
  const status = result.reason === "forbidden" ? 403 : result.ok ? 200 : 400;
  return NextResponse.json(result, { status });
}