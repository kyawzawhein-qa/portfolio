export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("theme");if(t==="light"){document.documentElement.classList.remove("dark");}else{document.documentElement.classList.add("dark");}}catch(e){}})();`;

/** Precomputed for Edge middleware (no Node crypto). */
const THEME_SCRIPT_HASH = "'sha256-rAM865iTkOtaC8s4yKfgFrtYQZCR5hMTape8fwi3ORw='";

export function themeScriptHash(): string {
  return THEME_SCRIPT_HASH;
}

export function buildContentSecurityPolicy(nonce: string, ga4Enabled: boolean): string {
  const gaScript = ga4Enabled ? " https://www.googletagmanager.com https://www.google-analytics.com" : "";
  const gaConnect = ga4Enabled ? " https://www.google-analytics.com https://region1.google-analytics.com" : "";
  const gaImg = ga4Enabled ? " https://www.google-analytics.com" : "";

  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' ${themeScriptHash()}${gaScript}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:" + gaImg,
    "font-src 'self'",
    `connect-src 'self'${gaConnect}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'"
  ];
  return directives.join("; ");
}