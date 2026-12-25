import { prisma } from "@/lib/prisma";
import { getGoogleAccessToken } from "@/lib/analytics/google-jwt";

export type GscConfig = {
  clientEmail: string;
  privateKey: string;
  siteUrl: string;
};

export function readGscConfig(): GscConfig | null {
  const clientEmail = process.env.GSC_SERVICE_ACCOUNT_EMAIL?.trim();
  const privateKey = process.env.GSC_PRIVATE_KEY?.trim();
  const siteUrl = process.env.GSC_SITE_URL?.trim();
  if (!clientEmail || !privateKey || !siteUrl) return null;
  return { clientEmail, privateKey, siteUrl };
}

export type GscRow = {
  keys: string[];
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
};

export type GscReport = {
  startDate: string;
  endDate: string;
  rows: GscRow[];
  fetchedAt: string;
};

const CACHE_HOURS = 6;

export async function fetchSearchAnalytics(startDate: string, endDate: string): Promise<GscReport | { error: string }> {
  const config = readGscConfig();
  if (!config) {
    return { error: "not_configured" };
  }

  const cacheKey = `gsc:${startDate}:${endDate}:${config.siteUrl}`;
  const cached = await prisma.analyticsGscCache.findUnique({ where: { cacheKey } });
  if (cached && cached.expiresAt > new Date()) {
    return JSON.parse(cached.payload) as GscReport;
  }

  try {
    const token = await getGoogleAccessToken(config.clientEmail, config.privateKey, [
      "https://www.googleapis.com/auth/webmasters.readonly"
    ]);
    const siteEnc = encodeURIComponent(config.siteUrl);
    const url = `https://www.googleapis.com/webmasters/v3/sites/${siteEnc}/searchAnalytics/query`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        startDate,
        endDate,
        dimensions: ["query", "page"],
        rowLimit: 250
      })
    });

    if (!res.ok) {
      const text = await res.text();
      return { error: `api_${res.status}:${text.slice(0, 180)}` };
    }

    const data = (await res.json()) as {
      rows?: Array<{
        keys?: string[];
        clicks?: number;
        impressions?: number;
        ctr?: number;
        position?: number;
      }>;
    };

    const report: GscReport = {
      startDate,
      endDate,
      rows: (data.rows ?? []).map((r) => ({
        keys: r.keys ?? [],
        clicks: r.clicks ?? 0,
        impressions: r.impressions ?? 0,
        ctr: r.ctr ?? 0,
        position: r.position ?? 0
      })),
      fetchedAt: new Date().toISOString()
    };

    const expiresAt = new Date(Date.now() + CACHE_HOURS * 60 * 60 * 1000);
    await prisma.analyticsGscCache.upsert({
      where: { cacheKey },
      create: { cacheKey, payload: JSON.stringify(report), expiresAt },
      update: { payload: JSON.stringify(report), fetchedAt: new Date(), expiresAt }
    });

    return report;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "unknown_error" };
  }
}