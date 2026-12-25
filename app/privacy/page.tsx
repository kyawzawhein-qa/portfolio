import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How kyawzawhein.com collects and uses visit analytics."
};

export default function PrivacyPage() {
  return (
    <article className="prose prose-slate dark:prose-invert max-w-none">
      <div className="glass-card p-6 md:p-8">
        <h1 className="font-display text-3xl font-semibold text-foreground">Privacy &amp; analytics</h1>
        <p className="mt-2 text-muted-foreground">
          This site uses first-party analytics to understand traffic and improve content. Last updated: December 2026.
        </p>

        <section className="mt-8 space-y-3 text-foreground">
          <h2 className="font-display text-xl font-medium">First-party analytics (always on for most visitors)</h2>
          <p>
            When you browse public pages, the site records a privacy-oriented pageview event in its own database (SQLite
            on the server). There are no third-party analytics cookies for this layer.
          </p>
          <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
            <li>
              <strong className="text-foreground">Page path</strong>, blog post slug when applicable, and approximate time
              on page (sent when you leave or hide the tab).
            </li>
            <li>
              <strong className="text-foreground">Referrer</strong> and UTM campaign parameters from the URL.
            </li>
            <li>
              <strong className="text-foreground">Country / region / city</strong> when Cloudflare provides them on the
              request (no GPS).
            </li>
            <li>
              <strong className="text-foreground">Device type, OS, and browser</strong> derived from your browser&apos;s user-agent string.
            </li>
            <li>
              <strong className="text-foreground">Browser language</strong> preference.
            </li>
            <li>
              <strong className="text-foreground">Unique visitors</strong> are counted using a daily-rotating salted hash of
              your IP address. Raw IP addresses and full user-agent strings are not stored in the analytics tables.
            </li>
          </ul>
          <p className="text-muted-foreground">
            A separate legacy visitor counter may set a first-party httpOnly cookie (<code>kzh_visitor</code>) to avoid
            double-counting lifetime unique visitors for the public counter display.
          </p>
        </section>

        <section className="mt-8 space-y-3">
          <h2 className="font-display text-xl font-medium text-foreground">What we do not do</h2>
          <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
            <li>No sale of personal data.</li>
            <li>No ethnicity or &quot;kind of person&quot; inference beyond country and language.</li>
            <li>Automated traffic identified as bots is not recorded.</li>
            <li>Visits while signed in as site admin are excluded from analytics.</li>
            <li>
              If your browser sends <strong className="text-foreground">Do Not Track</strong> or{" "}
              <strong className="text-foreground">Global Privacy Control</strong>, first-party analytics events are not
              recorded.
            </li>
          </ul>
        </section>

        <section className="mt-8 space-y-3">
          <h2 className="font-display text-xl font-medium text-foreground">Optional Google Analytics 4</h2>
          <p className="text-muted-foreground">
            When the site owner enables GA4, a consent banner asks before loading Google&apos;s gtag script. If you accept,
            Google may collect additional usage data under Google&apos;s policies, including thresholded demographics when
            Google Signals is enabled on the GA4 property. If you decline, GA4 does not load.
          </p>
        </section>

        <section className="mt-8 space-y-3">
          <h2 className="font-display text-xl font-medium text-foreground">Retention</h2>
          <p className="text-muted-foreground">
            Detailed pageview rows are rolled into daily summaries and removed after about 90 days. Aggregates may be kept
            longer for trend charts.
          </p>
        </section>

        <section className="mt-8 space-y-3">
          <h2 className="font-display text-xl font-medium text-foreground">Contact</h2>
          <p className="text-muted-foreground">
            Questions about this policy: use the{" "}
            <Link href="/" className="text-accent hover:underline">
              contact form
            </Link>{" "}
            on the portfolio homepage.
          </p>
        </section>
      </div>
    </article>
  );
}