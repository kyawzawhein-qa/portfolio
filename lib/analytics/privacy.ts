/** Client-side: true when the visitor has asked not to be tracked. */
export function isDoNotTrackEnabled(): boolean {
  if (typeof navigator === "undefined") return false;
  const dnt = navigator.doNotTrack ?? (navigator as { msDoNotTrack?: string }).msDoNotTrack;
  return dnt === "1" || dnt === "yes";
}

/** Client-side Global Privacy Control (Sec-GPC signal mirrored in supporting browsers). */
export function isGlobalPrivacyControlEnabled(): boolean {
  if (typeof navigator === "undefined") return false;
  return (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
}

export function clientRequestsNoAnalytics(): boolean {
  return isDoNotTrackEnabled() || isGlobalPrivacyControlEnabled();
}

export function headersIndicateNoTrack(headers: Headers): boolean {
  const dnt = headers.get("dnt") ?? headers.get("DNT");
  if (dnt === "1") return true;
  const gpc = headers.get("sec-gpc") ?? headers.get("Sec-GPC");
  if (gpc === "1") return true;
  return false;
}