import { NextRequest, NextResponse } from "next/server";
import { recordPageview } from "@/lib/analytics/record";
import { parseCollectBody } from "@/lib/analytics/validate";
import { rateLimitAnalytics } from "@/lib/analytics/rate-limit";

export const dynamic = "force-dynamic";

function peerAddressFromRequest(request: NextRequest): string | null {
  const socket = (request as NextRequest & { socket?: { remoteAddress?: string } }).socket;
  return socket?.remoteAddress ?? null;
}

export async function POST(request: NextRequest) {
  const headerList = request.headers;
  const ipOptions = { peerAddress: peerAddressFromRequest(request) };
  const limited = await rateLimitAnalytics(headerList, ipOptions);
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

  const result = await recordPageview(headerList, parsed.data, ipOptions);

  if (!result.ok) {
    return NextResponse.json({ ok: false, reason: result.reason });
  }

  return NextResponse.json({ ok: true, viewId: result.viewId });
}