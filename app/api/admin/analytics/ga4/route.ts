import { NextResponse } from "next/server";
import { adminAnalyticsGetOnly, requireAdminAnalyticsApi } from "@/lib/admin-api";
import { fetchGa4Demographics, readGa4AdminConfig } from "@/lib/analytics/ga4";
import { parseDateRange } from "@/lib/analytics/aggregate";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const blocked = adminAnalyticsGetOnly(request.method);
  if (blocked) return blocked;
  const { error } = await requireAdminAnalyticsApi();
  if (error) return error;

  if (!readGa4AdminConfig()) {
    return NextResponse.json({ configured: false });
  }

  const url = new URL(request.url);
  const range = parseDateRange(url.searchParams.get("from"), url.searchParams.get("to"));
  const data = await fetchGa4Demographics(range.from, range.to);

  if ("error" in data) {
    return NextResponse.json({ configured: true, error: data.error });
  }

  return NextResponse.json({ configured: true, demographics: data });
}