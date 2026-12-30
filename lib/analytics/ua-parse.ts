export type ParsedUa = {
  deviceType: "desktop" | "mobile" | "tablet" | "unknown";
  osName: string;
  browserName: string;
};

export function parseUserAgent(userAgent: string | null): ParsedUa {
  const ua = (userAgent ?? "").trim();
  if (!ua) {
    return { deviceType: "unknown", osName: "Unknown", browserName: "Unknown" };
  }

  let deviceType: ParsedUa["deviceType"] = "desktop";
  if (/ipad|tablet|kindle|playbook|silk/i.test(ua)) deviceType = "tablet";
  else if (/mobile|iphone|ipod|android.*mobile|windows phone/i.test(ua)) deviceType = "mobile";

  let osName = "Unknown";
  if (/windows nt/i.test(ua)) osName = "Windows";
  else if (/mac os x|macintosh/i.test(ua)) osName = "macOS";
  else if (/android/i.test(ua)) osName = "Android";
  else if (/iphone|ipad|ipod/i.test(ua)) osName = "iOS";
  else if (/linux/i.test(ua)) osName = "Linux";
  else if (/cros/i.test(ua)) osName = "Chrome OS";

  let browserName = "Unknown";
  if (/edg\//i.test(ua)) browserName = "Edge";
  else if (/opr\/|opera/i.test(ua)) browserName = "Opera";
  else if (/firefox\//i.test(ua)) browserName = "Firefox";
  else if (/chrome\//i.test(ua) && !/edg\//i.test(ua)) browserName = "Chrome";
  else if (/safari\//i.test(ua) && !/chrome\//i.test(ua)) browserName = "Safari";

  return { deviceType, osName, browserName };
}