/** Plain-text device label for admin passkeys (trimmed, max 64 chars). */
export function sanitizePasskeyDeviceName(name: string, fallback = "Passkey"): string {
  const trimmed = name.replace(/[\u0000-\u001f\u007f]/g, "").trim();
  const base = trimmed || fallback;
  return base.slice(0, 64);
}