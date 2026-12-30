import {
  sanitizeGeoCity,
  sanitizeGeoCountry,
  sanitizeGeoRegion,
  stripControlChars
} from "@/lib/security/sanitize";

export type GeoFromHeaders = {
  country: string | null;
  region: string | null;
  city: string | null;
};

function readHeader(headers: Headers, ...names: string[]): string | null {
  for (const name of names) {
    const v = headers.get(name);
    if (v) return stripControlChars(v.trim());
  }
  return null;
}

/** Cloudflare (and compatible) geo headers; validated, empty when absent or invalid. */
export function geoFromHeaders(headers: Headers): GeoFromHeaders {
  const countryRaw = readHeader(headers, "cf-ipcountry", "CF-IPCountry");
  const regionRaw = readHeader(headers, "cf-region", "cf-regioncode", "CF-Region");
  const cityRaw = readHeader(headers, "cf-ipcity", "CF-IPCity");

  return {
    country: sanitizeGeoCountry(countryRaw?.toUpperCase() ?? null),
    region: sanitizeGeoRegion(regionRaw),
    city: sanitizeGeoCity(cityRaw)
  };
}