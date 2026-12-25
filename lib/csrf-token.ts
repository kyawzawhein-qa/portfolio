export const CSRF_COOKIE = "kzh_csrf";

/** Edge-safe CSRF token (Web Crypto). */
export function generateCsrfToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}