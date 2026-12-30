export const ANALYTICS_COLLECT_EVENTS = ["pageview"] as const;
export const ANALYTICS_BEACON_EVENTS = ["page_duration"] as const;

export type AnalyticsCollectEvent = (typeof ANALYTICS_COLLECT_EVENTS)[number];
export type AnalyticsBeaconEvent = (typeof ANALYTICS_BEACON_EVENTS)[number];

export function isCollectEvent(value: unknown): value is AnalyticsCollectEvent {
  return typeof value === "string" && (ANALYTICS_COLLECT_EVENTS as readonly string[]).includes(value);
}

export function isBeaconEvent(value: unknown): value is AnalyticsBeaconEvent {
  return typeof value === "string" && (ANALYTICS_BEACON_EVENTS as readonly string[]).includes(value);
}