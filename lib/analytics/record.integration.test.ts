import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";

vi.mock("next-auth", () => ({
  getServerSession: vi.fn().mockResolvedValue(null)
}));

describe("recordPageview IP fallback", () => {
  beforeAll(async () => {
    const { getServerSession } = await import("next-auth");
    vi.mocked(getServerSession).mockResolvedValue(null);
  });

  afterAll(async () => {
    await prisma.analyticsPageview.deleteMany({
      where: { path: { in: ["/integration-no-ip", "/integration-caddy-ip"] } }
    });
  });

  it("records a pageview without IP using UA-only visitor hash", async () => {
    const { recordPageview } = await import("@/lib/analytics/record");
    const headers = new Headers({
      "user-agent": "Mozilla/5.0 (Windows NT 10.0) IntegrationTest/1.0"
    });
    const result = await recordPageview(headers, {
      event: "pageview",
      path: "/integration-no-ip",
      sessionKey: "validsession1",
      isLanding: true,
      referrer: null,
      pageUrl: null,
      language: null
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      const row = await prisma.analyticsPageview.findUnique({ where: { id: result.viewId } });
      expect(row?.path).toBe("/integration-no-ip");
    }
  });

  it("records with Caddy-style forwarded headers", async () => {
    const { recordPageview } = await import("@/lib/analytics/record");
    const headers = new Headers({
      "user-agent": "Mozilla/5.0 (Macintosh) IntegrationTest/1.0",
      "x-forwarded-for": "203.0.113.99",
      "x-forwarded-proto": "https",
      "x-forwarded-host": "kyawzawhein.com"
    });
    const result = await recordPageview(headers, {
      event: "pageview",
      path: "/integration-caddy-ip",
      sessionKey: "validsession2",
      isLanding: true,
      referrer: null,
      pageUrl: null,
      language: null
    });
    expect(result.ok).toBe(true);
  });
});