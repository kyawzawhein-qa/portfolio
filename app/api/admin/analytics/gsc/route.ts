import { NextResponse } from "next/server";
import { adminAnalyticsGetOnly, requireAdminAnalyticsApi } from "@/lib/admin-api";
import { fetchSearchAnalytics, readGscConfig } from "@/lib/analytics/gsc";
import { parseDateRange } from "@/lib/analytics/aggregate";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const blocked = adminAnalyticsGetOnly(request.method);
  if (blocked) return blocked;
  const { error } = await requireAdminAnalyticsApi();
  if (error) return error;

  if (!readGscConfig()) {
    return NextResponse.json({ configured: false });
  }

  const url = new URL(request.url);
  const range = parseDateRange(url.searchParams.get("from"), url.searchParams.get("to"));
  const report = await fetchSearchAnalytics(range.from, range.to);

  if ("error" in report) {
    return NextResponse.json({ configured: true, error: report.error });
  }

  return NextResponse.json({ configured: true, report });
}