import { getGoogleAccessToken } from "@/lib/analytics/google-jwt";

export type Ga4Config = {
  measurementId: string;
  propertyId: string;
  clientEmail: string;
  privateKey: string;
};

export function readGa4PublicConfig(): { measurementId: string } | null {
  const measurementId = process.env.GA4_MEASUREMENT_ID?.trim();
  if (!measurementId) return null;
  return { measurementId };
}

export function readGa4AdminConfig(): Ga4Config | null {
  const measurementId = process.env.GA4_MEASUREMENT_ID?.trim();
  const propertyId = process.env.GA4_PROPERTY_ID?.trim();
  const clientEmail = process.env.GA4_SERVICE_ACCOUNT_EMAIL?.trim() || process.env.GSC_SERVICE_ACCOUNT_EMAIL?.trim();
  const privateKey = process.env.GA4_PRIVATE_KEY?.trim() || process.env.GSC_PRIVATE_KEY?.trim();
  if (!measurementId || !propertyId || !clientEmail || !privateKey) return null;
  return { measurementId, propertyId, clientEmail, privateKey };
}

export type Ga4Demographics = {
  ageBrackets: Array<{ bracket: string; activeUsers: number }>;
  genders: Array<{ gender: string; activeUsers: number }>;
  note: string;
};

export async function fetchGa4Demographics(startDate: string, endDate: string): Promise<Ga4Demographics | { error: string }> {
  const config = readGa4AdminConfig();
  if (!config) {
    return { error: "not_configured" };
  }

  try {
    const token = await getGoogleAccessToken(config.clientEmail, config.privateKey, [
      "https://www.googleapis.com/auth/analytics.readonly"
    ]);
    const url = `https://analyticsdata.googleapis.com/v1beta/properties/${config.propertyId}:runReport`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        dateRanges: [{ startDate, endDate }],
        dimensions: [{ name: "userAgeBracket" }, { name: "userGender" }],
        metrics: [{ name: "activeUsers" }],
        keepEmptyRows: false
      })
    });

    if (!res.ok) {
      const text = await res.text();
      return { error: `api_${res.status}:${text.slice(0, 200)}` };
    }

    const data = (await res.json()) as {
      rows?: Array<{
        dimensionValues?: Array<{ value?: string }>;
        metricValues?: Array<{ value?: string }>;
      }>;
    };

    const ageMap = new Map<string, number>();
    const genderMap = new Map<string, number>();

    for (const row of data.rows ?? []) {
      const age = row.dimensionValues?.[0]?.value ?? "unknown";
      const gender = row.dimensionValues?.[1]?.value ?? "unknown";
      const users = Number(row.metricValues?.[0]?.value ?? 0);
      if (age && age !== "unknown") {
        ageMap.set(age, (ageMap.get(age) ?? 0) + users);
      }
      if (gender && gender !== "unknown") {
        genderMap.set(gender, (genderMap.get(gender) ?? 0) + users);
      }
    }

    return {
      ageBrackets: [...ageMap.entries()].map(([bracket, activeUsers]) => ({ bracket, activeUsers })),
      genders: [...genderMap.entries()].map(([gender, activeUsers]) => ({ gender, activeUsers })),
      note: "Thresholded data from Google Analytics 4 with Google Signals enabled. Small cohorts may be hidden."
    };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "unknown_error" };
  }
}