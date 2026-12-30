"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { SimpleBarChart } from "@/components/admin/analytics/SimpleBarChart";
import { SimpleLineChart } from "@/components/admin/analytics/SimpleLineChart";

type Tab = "overview" | "audience" | "seo";

type Summary = {
  range: { from: string; to: string };
  totals: { pageviews: number; uniqueVisitors: number; sessions: number; avgDurationMs: number };
  trafficByDay: Array<{ day: string; pageviews: number }>;
  topPages: Array<{ key: string; count: number }>;
  topPosts: Array<{ key: string; count: number }>;
  referrers: Array<{ key: string; count: number }>;
  countries: Array<{ key: string; count: number }>;
  regions: Array<{ key: string; count: number }>;
  cities: Array<{ key: string; count: number }>;
  devices: Array<{ key: string; count: number }>;
  osNames: Array<{ key: string; count: number }>;
  browsers: Array<{ key: string; count: number }>;
  languages: Array<{ key: string; count: number }>;
  utmSources: Array<{ key: string; count: number }>;
  utmMediums: Array<{ key: string; count: number }>;
  utmCampaigns: Array<{ key: string; count: number }>;
  landingPages: Array<{ key: string; count: number }>;
  exitPages: Array<{ key: string; count: number }>;
};

type GscResponse =
  | { configured: false }
  | { configured: true; error?: string; report?: { rows: Array<{ keys: string[]; clicks: number; impressions: number; ctr: number; position: number }> } };

type Ga4Response =
  | { configured: false }
  | {
      configured: true;
      error?: string;
      demographics?: {
        ageBrackets: Array<{ bracket: string; activeUsers: number }>;
        genders: Array<{ gender: string; activeUsers: number }>;
        note: string;
      };
    };

const PRESETS: Array<{ label: string; days: number }> = [
  { label: "7 days", days: 7 },
  { label: "30 days", days: 30 },
  { label: "90 days", days: 90 }
];

function isoDaysAgo(n: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${s % 60}s`;
}

export default function AnalyticsDashboard() {
  const [tab, setTab] = useState<Tab>("overview");
  const [from, setFrom] = useState(isoDaysAgo(30));
  const [to, setTo] = useState(isoDaysAgo(0));
  const [summary, setSummary] = useState<Summary | null>(null);
  const [gsc, setGsc] = useState<GscResponse | null>(null);
  const [ga4, setGa4] = useState<Ga4Response | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const query = useMemo(() => `from=${from}&to=${to}`, [from, to]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sRes, gRes, aRes] = await Promise.all([
        fetch(`/api/admin/analytics/summary?${query}`),
        fetch(`/api/admin/analytics/gsc?${query}`),
        fetch(`/api/admin/analytics/ga4?${query}`)
      ]);
      if (!sRes.ok) throw new Error("Failed to load analytics");
      setSummary((await sRes.json()) as Summary);
      setGsc((await gRes.json()) as GscResponse);
      setGa4((await aRes.json()) as Ga4Response);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Load failed");
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  const applyPreset = (days: number) => {
    setFrom(isoDaysAgo(days));
    setTo(isoDaysAgo(0));
  };

  const toBar = (rows: Array<{ key: string; count: number }>) => rows.map((r) => ({ label: r.key, value: r.count }));

  return (
    <div className="space-y-6">
      <div className="glass-card p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="font-display text-2xl font-semibold text-foreground">SEO &amp; traffic</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              First-party, cookieless metrics from this site. Google data loads only when you connect env credentials.
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyPreset(p.days)}
                className="rounded-lg border border-border bg-muted/50 px-3 py-1.5 text-sm hover:border-accent/40"
              >
                {p.label}
              </button>
            ))}
            <label className="text-xs text-muted-foreground">
              From
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="mt-1 block rounded-lg border border-border bg-card px-2 py-1 text-sm text-foreground"
              />
            </label>
            <label className="text-xs text-muted-foreground">
              To
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="mt-1 block rounded-lg border border-border bg-card px-2 py-1 text-sm text-foreground"
              />
            </label>
            <button
              type="button"
              onClick={load}
              className="rounded-lg bg-accent px-3 py-2 text-sm font-medium text-white hover:opacity-90 dark:text-slate-950"
            >
              Apply
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
          {(
            [
              ["overview", "Overview"],
              ["audience", "Audience & devices"],
              ["seo", "SEO (Search Console)"]
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-lg px-3 py-1.5 text-sm ${
                tab === id
                  ? "bg-accent/15 text-accent ring-1 ring-accent/30"
                  : "border border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {error && <p className="text-sm text-red-500">{error}</p>}

      {!loading && summary && tab === "overview" && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Pageviews", value: summary.totals.pageviews },
              { label: "Unique visitors", value: summary.totals.uniqueVisitors },
              { label: "Sessions", value: summary.totals.sessions },
              { label: "Avg. time on page", value: formatDuration(summary.totals.avgDurationMs) }
            ].map((card) => (
              <div key={card.label} className="glass-card p-4">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">{card.label}</p>
                <p className="mt-2 font-display text-2xl font-semibold text-foreground">{card.value}</p>
              </div>
            ))}
          </div>

          <div className="glass-card p-5">
            <h2 className="font-display text-lg font-medium">Traffic over time</h2>
            <div className="mt-4">
              <SimpleLineChart
                points={summary.trafficByDay.map((d) => ({ label: d.day.slice(5), value: d.pageviews }))}
              />
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Section title="Top pages">
              <SimpleBarChart items={toBar(summary.topPages)} />
            </Section>
            <Section title="Top blog posts">
              <SimpleBarChart items={toBar(summary.topPosts)} />
            </Section>
            <Section title="Referrers">
              <SimpleBarChart items={toBar(summary.referrers)} />
            </Section>
            <Section title="UTM sources">
              <SimpleBarChart items={toBar(summary.utmSources)} />
            </Section>
            <Section title="Landing pages">
              <SimpleBarChart items={toBar(summary.landingPages)} />
            </Section>
            <Section title="Exit pages">
              <SimpleBarChart items={toBar(summary.exitPages)} />
            </Section>
          </div>
        </>
      )}

      {!loading && summary && tab === "audience" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Section title="Countries">
            <SimpleBarChart items={toBar(summary.countries)} />
          </Section>
          <Section title="Regions">
            <SimpleBarChart items={toBar(summary.regions)} />
          </Section>
          <Section title="Cities">
            <SimpleBarChart items={toBar(summary.cities)} />
          </Section>
          <Section title="Browser languages">
            <SimpleBarChart items={toBar(summary.languages)} />
          </Section>
          <Section title="Devices">
            <SimpleBarChart items={toBar(summary.devices)} />
          </Section>
          <Section title="Operating systems">
            <SimpleBarChart items={toBar(summary.osNames)} />
          </Section>
          <Section title="Browsers">
            <SimpleBarChart items={toBar(summary.browsers)} />
          </Section>
          <Section title="UTM campaigns">
            <SimpleBarChart items={toBar(summary.utmCampaigns)} />
          </Section>

          <div className="glass-card p-5 lg:col-span-2">
            <h2 className="font-display text-lg font-medium">Optional GA4 demographics</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Age and gender appear only when GA4 + Google Signals are configured and the visitor accepted the consent
              banner. Otherwise use country and language above.
            </p>
            {ga4?.configured === false && (
              <div className="mt-4 rounded-xl border border-dashed border-border bg-muted/30 p-4 text-sm text-muted-foreground">
                Not connected. Set <code className="text-foreground">GA4_MEASUREMENT_ID</code>,{" "}
                <code className="text-foreground">GA4_PROPERTY_ID</code>, and service account credentials in{" "}
                <code className="text-foreground">.env</code> (see <code className="text-foreground">.env.example</code>
                ).
              </div>
            )}
            {ga4?.configured && "error" in ga4 && ga4.error && (
              <p className="mt-4 text-sm text-amber-600 dark:text-amber-400">{ga4.error}</p>
            )}
            {ga4?.configured && ga4.demographics && (
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div>
                  <h3 className="text-sm font-medium text-foreground">Age (thresholded)</h3>
                  <SimpleBarChart
                    items={ga4.demographics.ageBrackets.map((r) => ({
                      label: r.bracket,
                      value: r.activeUsers
                    }))}
                  />
                </div>
                <div>
                  <h3 className="text-sm font-medium text-foreground">Gender (thresholded)</h3>
                  <SimpleBarChart
                    items={ga4.demographics.genders.map((r) => ({
                      label: r.gender,
                      value: r.activeUsers
                    }))}
                  />
                </div>
                <p className="md:col-span-2 text-xs text-muted-foreground">{ga4.demographics.note}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {!loading && tab === "seo" && (
        <div className="glass-card p-5">
          <h2 className="font-display text-lg font-medium">Google Search Console</h2>
          <p className="mt-1 text-sm text-muted-foreground">Queries and pages from the Search Console API (cached ~6h).</p>

          {gsc?.configured === false && (
            <div className="mt-4 space-y-2 rounded-xl border border-dashed border-border bg-muted/30 p-4 text-sm text-muted-foreground">
              <p className="font-medium text-foreground">Not connected</p>
              <ol className="list-decimal space-y-1 pl-5">
                <li>Create a Google Cloud project (free tier) and enable the Search Console API.</li>
                <li>Create a service account, download the JSON key, and add the service account email as a user on your Search Console property.</li>
                <li>
                  Set <code className="text-foreground">GSC_SERVICE_ACCOUNT_EMAIL</code>,{" "}
                  <code className="text-foreground">GSC_PRIVATE_KEY</code> (PEM, use <code>\n</code> escapes in .env), and{" "}
                  <code className="text-foreground">GSC_SITE_URL</code> (e.g. <code>sc-domain:kyawzawhein.com</code> or{" "}
                  <code>https://kyawzawhein.com/</code>).
                </li>
                <li>Redeploy or restart the app so env vars load.</li>
              </ol>
            </div>
          )}

          {gsc?.configured && gsc.error && (
            <p className="mt-4 text-sm text-amber-600 dark:text-amber-400">{gsc.error}</p>
          )}

          {gsc?.configured && gsc.report && (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="py-2 pr-3 font-medium">Query</th>
                    <th className="py-2 pr-3 font-medium">Page</th>
                    <th className="py-2 pr-3 font-medium">Clicks</th>
                    <th className="py-2 pr-3 font-medium">Impr.</th>
                    <th className="py-2 pr-3 font-medium">CTR</th>
                    <th className="py-2 font-medium">Pos.</th>
                  </tr>
                </thead>
                <tbody>
                  {gsc.report.rows.slice(0, 100).map((row, i) => (
                    <tr key={i} className="border-b border-border/60">
                      <td className="max-w-[200px] truncate py-2 pr-3">{String(row.keys[0] ?? "—")}</td>
                      <td className="max-w-[240px] truncate py-2 pr-3 text-muted-foreground">
                        {String(row.keys[1] ?? "—")}
                      </td>
                      <td className="py-2 pr-3 tabular-nums">{row.clicks}</td>
                      <td className="py-2 pr-3 tabular-nums">{row.impressions}</td>
                      <td className="py-2 pr-3 tabular-nums">{(row.ctr * 100).toFixed(1)}%</td>
                      <td className="py-2 tabular-nums">{row.position.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="glass-card p-5">
      <h2 className="font-display text-lg font-medium">{title}</h2>
      <div className="mt-3">{children}</div>
    </div>
  );
}