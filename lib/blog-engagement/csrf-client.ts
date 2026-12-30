import { ENGAGEMENT_CSRF_COOKIE } from "@/lib/security/csrf-constants";

/** Read the double-submit CSRF cookie set by engagement GET handlers. */
export function readEngagementCsrfFromDocument(): string {
  if (typeof document === "undefined") return "";
  const prefix = `${ENGAGEMENT_CSRF_COOKIE}=`;
  const entry = document.cookie.split("; ").find((row) => row.startsWith(prefix));
  if (!entry) return "";
  return decodeURIComponent(entry.slice(prefix.length));
}