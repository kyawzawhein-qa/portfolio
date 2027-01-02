import { prisma } from "@/lib/prisma";
import { parseAdminDateQuery } from "@/lib/analytics/validate";

export type DateRange = { from: string; to: string };

export function parseDateRange(fromParam: string | null, toParam: string | null): DateRange {
  const today = new Date().toISOString().slice(0, 10);
  const from = parseAdminDateQuery(fromParam) ?? shiftDays(today, -30);
  const to = parseAdminDateQuery(toParam) ?? today;
  return from <= to ? { from, to } : { from: to, to: from };
}

function shiftDays(isoDay: string, delta: number): string {
  const d = new Date(`${isoDay}T12:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

type RowCount = { key: string; count: number };

type GroupField =
  | "path"
  | "referrer"
  | "country"
  | "region"
  | "city"
  | "deviceType"
  | "osName"
  | "browserName"
  | "language"
  | "utmSource"
  | "utmMedium"
  | "utmCampaign"
  | "postSlug";

export const ANALYTICS_GROUP_BY_FIELDS: GroupField[] = [
  "path",
  "postSlug",
  "referrer",
  "country",
  "region",
  "city",
  "deviceType",
  "osName",
  "browserName",
  "language",
  "utmSource",
  "utmMedium",
  "utmCampaign"
];

const NULLABLE_GROUP_FIELDS = new Set<GroupField>([
  "postSlug",
  "referrer",
  "country",
  "region",
  "city",
  "deviceType",
  "osName",
  "browserName",
  "language",
  "utmSource",
  "utmMedium",
  "utmCampaign"
]);

function groupByWhere(range: DateRange, field: GroupField) {
  const where: { day: { gte: string; lte: string }; [key: string]: unknown } = {
    day: { gte: range.from, lte: range.to }
  };
  if (NULLABLE_GROUP_FIELDS.has(field)) {
    where[field] = { not: null };
  }
  return where;
}

export async function groupAnalyticsPageviewsByField(
  range: DateRange,
  field: GroupField
): Promise<RowCount[]> {
  return groupBy(range, field);
}

async function groupBy(range: DateRange, field: GroupField): Promise<RowCount[]> {
  const rows = await prisma.analyticsPageview.groupBy({
    by: [field],
    where: groupByWhere(range, field),
    _count: { _all: true }
  });
  return rows
    .map((r) => {
      const key = (r as Record<GroupField, string | null>)[field];
      return { key: key ?? "", count: r._count._all };
    })
    .filter((r) => r.key.length > 0)
    .sort((a, b) => b.count - a.count);
}

export async function fetchAnalyticsSummary(range: DateRange) {
  const where = { day: { gte: range.from, lte: range.to } };

  const [pageviews, visitors, sessions, byDay] = await Promise.all([
    prisma.analyticsPageview.count({ where }),
    prisma.analyticsPageview.groupBy({
      by: ["visitorHash"],
      where,
      _count: { _all: true }
    }),
    prisma.analyticsPageview.groupBy({
      by: ["sessionKey"],
      where,
      _count: { _all: true }
    }),
    prisma.analyticsPageview.groupBy({
      by: ["day"],
      where,
      _count: { _all: true },
      orderBy: { day: "asc" }
    })
  ]);

  const durationAgg = await prisma.analyticsPageview.aggregate({
    where: { ...where, durationMs: { not: null } },
    _avg: { durationMs: true },
    _count: { durationMs: true }
  });
  const avgDurationMs =
    durationAgg._count.durationMs > 0 ? Math.round(durationAgg._avg.durationMs ?? 0) : 0;

  const [
    topPages,
    topPosts,
    referrers,
    countries,
    regions,
    cities,
    devices,
    osNames,
    browsers,
    languages,
    utmSources,
    utmMediums,
    utmCampaigns,
    landingPages,
    exitPages
  ] = await Promise.all([
    groupBy(range, "path"),
    groupBy(range, "postSlug"),
    groupBy(range, "referrer"),
    groupBy(range, "country"),
    groupBy(range, "region"),
    groupBy(range, "city"),
    groupBy(range, "deviceType"),
    groupBy(range, "osName"),
    groupBy(range, "browserName"),
    groupBy(range, "language"),
    groupBy(range, "utmSource"),
    groupBy(range, "utmMedium"),
    groupBy(range, "utmCampaign"),
    topLandingExit(range, "isLanding"),
    topLandingExit(range, "isExit")
  ]);

  return {
    range,
    totals: {
      pageviews,
      uniqueVisitors: visitors.length,
      sessions: sessions.length,
      avgDurationMs
    },
    trafficByDay: byDay.map((d) => ({ day: d.day, pageviews: d._count._all })),
    topPages: topPages.slice(0, 20),
    topPosts: topPosts.slice(0, 20),
    referrers: referrers.slice(0, 20),
    countries: countries.slice(0, 25),
    regions: regions.slice(0, 25),
    cities: cities.slice(0, 25),
    devices: devices.slice(0, 10),
    osNames: osNames.slice(0, 15),
    browsers: browsers.slice(0, 15),
    languages: languages.slice(0, 20),
    utmSources: utmSources.slice(0, 20),
    utmMediums: utmMediums.slice(0, 20),
    utmCampaigns: utmCampaigns.slice(0, 20),
    landingPages: landingPages.slice(0, 15),
    exitPages: exitPages.slice(0, 15)
  };
}

async function topLandingExit(range: DateRange, flag: "isLanding" | "isExit"): Promise<RowCount[]> {
  const rows = await prisma.analyticsPageview.groupBy({
    by: ["path"],
    where: {
      day: { gte: range.from, lte: range.to },
      [flag]: true
    },
    _count: { _all: true }
  });
  return rows.map((r) => ({ key: r.path, count: r._count._all })).sort((a, b) => b.count - a.count);
}

/** Merge old raw rows into rollups and delete beyond retention days. */
export async function rollupAndPurge(retentionDays = 90): Promise<{ purgedBefore: string }> {
  const cutoff = shiftDays(new Date().toISOString().slice(0, 10), -retentionDays);

  const oldDays = await prisma.analyticsPageview.findMany({
    where: { day: { lt: cutoff } },
    distinct: ["day"],
    select: { day: true }
  });

  for (const { day } of oldDays) {
    await rollupDay(day);
    await prisma.analyticsPageview.deleteMany({ where: { day } });
  }

  return { purgedBefore: cutoff };
}

async function rollupDay(day: string) {
  const dimensions: Array<{ dimension: string; field: GroupField }> = [
    { dimension: "path", field: "path" },
    { dimension: "country", field: "country" },
    { dimension: "referrer", field: "referrer" }
  ];

  for (const { dimension, field } of dimensions) {
    const rollupWhere: { day: string; [key: string]: unknown } = { day };
    if (NULLABLE_GROUP_FIELDS.has(field)) {
      rollupWhere[field] = { not: null };
    }
    const rows = await prisma.analyticsPageview.groupBy({
      by: [field],
      where: rollupWhere,
      _count: { _all: true }
    });
    for (const row of rows) {
      const value = (row as Record<GroupField, string>)[field];
      if (!value) continue;
      const visitors = await prisma.analyticsPageview.groupBy({
        by: ["visitorHash"],
        where: { day, [field]: value },
        _count: { _all: true }
      });
      await prisma.analyticsDailyRollup.upsert({
        where: { day_dimension_value: { day, dimension, value } },
        create: {
          day,
          dimension,
          value,
          pageviews: row._count._all,
          visitors: visitors.length
        },
        update: {
          pageviews: { increment: row._count._all },
          visitors: visitors.length
        }
      });
    }
  }
}