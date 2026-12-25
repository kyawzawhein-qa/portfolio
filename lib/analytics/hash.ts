import { createHash } from "crypto";

/** UTC calendar day YYYY-MM-DD */
export function utcDayString(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Privacy-safe visitor id: rotates daily (salt + date + IP), never stores raw IP.
 */
export function dailyVisitorHash(ip: string, salt: string, day: string = utcDayString()): string {
  return createHash("sha256").update(`${day}:${ip}:${salt}`, "utf8").digest("hex");
}

export function hashSessionKey(sessionKey: string, salt: string): string {
  return createHash("sha256").update(`session:${sessionKey}:${salt}`, "utf8").digest("hex").slice(0, 32);
}