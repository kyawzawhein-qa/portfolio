"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { clientRequestsNoAnalytics } from "@/lib/analytics/privacy";

const CONSENT_KEY = "kzh_ga_consent";

type ConsentBannerProps = {
  measurementId: string;
};

function loadGtag(measurementId: string) {
  if (clientRequestsNoAnalytics()) return;
  if (document.getElementById("ga4-script")) return;
  const script = document.createElement("script");
  script.id = "ga4-script";
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  document.head.appendChild(script);
  (window as { dataLayer?: unknown[] }).dataLayer = (window as { dataLayer?: unknown[] }).dataLayer || [];
  function gtag(...args: unknown[]) {
    (window as { dataLayer?: unknown[] }).dataLayer?.push(args);
  }
  (window as { gtag?: typeof gtag }).gtag = gtag;
  gtag("js", new Date());
  gtag("config", measurementId, { anonymize_ip: true });
}

export default function ConsentBanner({ measurementId }: ConsentBannerProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (clientRequestsNoAnalytics()) return;
    try {
      const stored = localStorage.getItem(CONSENT_KEY);
      if (stored === "granted") {
        loadGtag(measurementId);
        return;
      }
      if (stored !== "denied") setVisible(true);
    } catch {
      setVisible(true);
    }
  }, [measurementId]);

  const accept = () => {
    if (clientRequestsNoAnalytics()) {
      setVisible(false);
      return;
    }
    try {
      localStorage.setItem(CONSENT_KEY, "granted");
    } catch {
      /* ignore */
    }
    loadGtag(measurementId);
    setVisible(false);
  };

  const decline = () => {
    try {
      localStorage.setItem(CONSENT_KEY, "denied");
    } catch {
      /* ignore */
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-lg rounded-2xl border border-border bg-card/95 p-4 text-sm shadow-card backdrop-blur md:left-auto md:right-6"
      role="dialog"
      aria-label="Analytics consent"
    >
      <p className="text-foreground">
        Optional Google Analytics (with Google Signals demographics) loads only if you accept. First-party analytics on
        this site stay cookieless either way.{" "}
        <Link href="/privacy" className="text-accent underline-offset-2 hover:underline">
          Privacy
        </Link>
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={accept}
          className="rounded-lg bg-accent px-3 py-1.5 font-medium text-white dark:text-slate-950"
        >
          Accept
        </button>
        <button
          type="button"
          onClick={decline}
          className="rounded-lg border border-border px-3 py-1.5 text-muted-foreground hover:text-foreground"
        >
          Decline
        </button>
      </div>
    </div>
  );
}