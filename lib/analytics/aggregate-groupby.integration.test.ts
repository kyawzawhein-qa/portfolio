import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  ANALYTICS_GROUP_BY_FIELDS,
  fetchAnalyticsSummary,
  groupAnalyticsPageviewsByField,
  parseDateRange
} from "@/lib/analytics/aggregate";
import { utcDayString } from "@/lib/analytics/hash";

const day = utcDayString();

describe("analytics groupBy (SQLite)", () => {
  beforeAll(async () => {
    await prisma.analyticsPageview.create({
      data: {
        day,
        visitorHash: "visitor-hash-integration",
        sessionKey: "session-key-integration",
        path: "/blog/hello",
        postSlug: "hello",
        referrer: "https://example.com",
        country: "US",
        region: "CA",
        city: "SF",
        deviceType: "desktop",
        osName: "Linux",
        browserName: "Chrome",
        language: "en",
        utmSource: "newsletter",
        utmMedium: "email",
        utmCampaign: "launch"
      }
    });
  });

  afterAll(async () => {
    await prisma.analyticsPageview.deleteMany({ where: { sessionKey: "session-key-integration" } });
  });

  for (const field of ANALYTICS_GROUP_BY_FIELDS) {
    it(`groupBy ${field} runs without Prisma validation errors`, async () => {
      const range = parseDateRange(day, day);
      const rows = await groupAnalyticsPageviewsByField(range, field);
      expect(rows.length).toBeGreaterThan(0);
    });
  }

  it("fetchAnalyticsSummary returns 200-shaped JSON", async () => {
    const range = parseDateRange(day, day);
    const summary = await fetchAnalyticsSummary(range);
    expect(summary.totals.pageviews).toBeGreaterThanOrEqual(1);
    expect(summary.topPages.some((r) => r.key === "/blog/hello")).toBe(true);
  });
});