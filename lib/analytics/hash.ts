import { createHash } from "crypto";
import { hashVisitorIp } from "@/lib/visitors";

/** UTC calendar day YYYY-MM-DD */
export function utcDayString(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Privacy-safe visitor id: same SHA-256 shape as {@link hashVisitorIp}, with a daily salt suffix.
 * Never store raw IP — only this hash in analytics tables.
 */
export function dailyVisitorHash(ip: string, salt: string, day: string = utcDayString()): string {
  return hashVisitorIp(ip, `${salt}:${day}`);
}

/** When no IP is available (direct local client), still bucket visitors without storing IP. */
export function dailyVisitorHashFromUserAgent(
  userAgent: string,
  salt: string,
  day: string = utcDayString()
): string {
  return createHash("sha256").update(`ua:${userAgent}:${salt}:${day}`, "utf8").digest("hex");
}

export function hashSessionKey(sessionKey: string, salt: string): string {
  return createHash("sha256").update(`session:${sessionKey}:${salt}`, "utf8").digest("hex").slice(0, 32);
}