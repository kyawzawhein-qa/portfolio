"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { clientRequestsNoAnalytics } from "@/lib/analytics/privacy";
import { isLikelyBot } from "@/lib/bot-detect";

const SESSION_KEY = "kzh_analytics_session";
const LANDING_KEY = "kzh_analytics_landing";

function getOrCreateSessionKey(): string {
  try {
    let key = sessionStorage.getItem(SESSION_KEY);
    if (!key) {
      key = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem(SESSION_KEY, key);
    }
    return key;
  } catch {
    return "ephemeral";
  }
}

function sendBeaconJson(url: string, data: Record<string, unknown>) {
  const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
  if (navigator.sendBeacon?.(url, blob)) return;
  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    keepalive: true,
    credentials: "same-origin"
  }).catch(() => {});
}

export default function AnalyticsTracker() {
  const pathname = usePathname();
  const viewIdRef = useRef<number | null>(null);
  const startedAtRef = useRef<number>(Date.now());

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (clientRequestsNoAnalytics()) return;
    if (isLikelyBot(navigator.userAgent)) return;
    if (pathname.startsWith("/admin") || pathname.startsWith("/login")) return;

    const isLanding = !sessionStorage.getItem(LANDING_KEY);
    if (isLanding) sessionStorage.setItem(LANDING_KEY, "1");

    startedAtRef.current = Date.now();
    viewIdRef.current = null;

    const sessionKey = getOrCreateSessionKey();
    fetch("/api/analytics/collect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({
        event: "pageview",
        path: pathname,
        sessionKey,
        pageUrl: window.location.href,
        referrer: document.referrer || undefined,
        language: navigator.language,
        isLanding
      })
    })
      .then((r) => r.json())
      .then((data: { ok?: boolean; viewId?: number }) => {
        if (data.ok && typeof data.viewId === "number") {
          viewIdRef.current = data.viewId;
        }
      })
      .catch(() => {});

    const flush = (isExit: boolean) => {
      const viewId = viewIdRef.current;
      if (!viewId) return;
      const durationMs = Date.now() - startedAtRef.current;
      sendBeaconJson("/api/analytics/beacon", {
        event: "page_duration",
        viewId,
        sessionKey: getOrCreateSessionKey(),
        durationMs,
        isExit
      });
      viewIdRef.current = null;
    };

    const onHide = () => flush(true);
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush(true);
    };

    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onVisibility);
      flush(false);
    };
  }, [pathname]);

  return null;
}