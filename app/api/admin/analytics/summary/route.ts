import { NextResponse } from "next/server";
import { adminAnalyticsGetOnly, requireAdminAnalyticsApi } from "@/lib/admin-api";
import { fetchAnalyticsSummary, parseDateRange } from "@/lib/analytics/aggregate";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const blocked = adminAnalyticsGetOnly(request.method);
  if (blocked) return blocked;
  const { error } = await requireAdminAnalyticsApi();
  if (error) return error;

  const url = new URL(request.url);
  const range = parseDateRange(url.searchParams.get("from"), url.searchParams.get("to"));
  const summary = await fetchAnalyticsSummary(range);
  return NextResponse.json(summary);
}