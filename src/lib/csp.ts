// The Content-Security-Policy of every page.
//
// Every page is prerendered at build time, so no per-request nonce can reach its HTML. Its policy names each inline
// script the page runs by its sha256 instead (src/lib/script-hashes.js, filled after the build by
// scripts/csp-hashes.mjs). A page that is rendered per request (the global 404 under /_next/, and every page under
// `next dev`) gets a fresh nonce, plus the hash of the site's own inline script, which carries no nonce.
//
// Production allows no 'unsafe-inline' and no 'unsafe-eval' for scripts, no inline style, no inline event handler,
// and fonts and pictures from the site only. Cloudflare Web Analytics stays on: Cloudflare adds its beacon script
// to the page, and the beacon reports to its own origin; those two origins are the only ones outside the site.
// No 'strict-dynamic': with it a browser ignores the host list, and the beacon, which Cloudflare inserts without a
// nonce or a hash, would be blocked.
//
// Development keeps 'unsafe-inline' and 'unsafe-eval' (Next's dev tools emit inline scripts and styles and need eval
// for source maps) and sets no nonce: a nonce makes a browser ignore 'unsafe-inline'.

/** Where Cloudflare Web Analytics loads its beacon from, and where the beacon reports. */
export const CF_BEACON_SCRIPT = "https://static.cloudflareinsights.com";
export const CF_BEACON_REPORT = "https://cloudflareinsights.com";

export function generateNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

/**
 * The policy for a page whose inline scripts are allowed by `sources`: their 'sha256-...' hashes, or a
 * 'nonce-...' and the hashes of the site's own scripts.
 */
export function buildCsp(opts: { sources: readonly string[]; isProduction: boolean }): string {
  const { sources, isProduction } = opts;
  const scriptSrc = isProduction
    ? ["'self'", ...sources, CF_BEACON_SCRIPT].join(" ")
    : `'self' 'unsafe-inline' 'unsafe-eval' ${CF_BEACON_SCRIPT}`;
  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    ...(isProduction ? ["script-src-attr 'none'"] : []),
    isProduction ? "style-src 'self'" : "style-src 'self' 'unsafe-inline'",
    isProduction ? "font-src 'self'" : "font-src 'self' data:",
    isProduction ? "img-src 'self'" : "img-src 'self' data:",
    // The site calls nothing but its own origin and the analytics beacon: it has no form and no API.
    `connect-src 'self' ${CF_BEACON_REPORT}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join("; ");
}
