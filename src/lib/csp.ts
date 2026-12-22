// Content-Security-Policy construction (NFR-SEC-1). In production we emit a
// per-request nonce and drop 'unsafe-inline' from script-src, so an injected
// inline <script> won't execute (the largest open XSS-mitigation gap). Next's
// App Router reads the nonce from the request CSP header set by middleware and
// stamps it onto its own hydration/data scripts automatically; our one external
// script (/theme-init.js) is allowed by 'self'.
//
// Production is otherwise the family form of the product sites: no inline event
// handler, no inline style, fonts and pictures from the site only. The family
// form allows 'unsafe-inline' scripts for prerendered pages; these pages are
// rendered per request, so the nonce stays, which is the stricter of the two.
//
// In development we keep 'unsafe-inline'/'unsafe-eval' (Next's dev tooling emits
// un-nonced inline scripts and styles, and needs eval for source maps) and do not
// set a nonce: a nonce would make browsers ignore 'unsafe-inline' and break dev.

export function generateNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

/** Where Cloudflare Web Analytics loads its beacon from, and where the beacon reports. */
export const CF_BEACON_SCRIPT = "https://static.cloudflareinsights.com";
export const CF_BEACON_REPORT = "https://cloudflareinsights.com";

export function buildCsp(opts: { nonce?: string; isProduction: boolean }): string {
  const { nonce, isProduction } = opts;
  // Cloudflare Web Analytics stays on: Cloudflare adds its beacon script to the page, and the
  // beacon reports to its own origin. Those two origins are the only ones outside the site.
  const scriptSrc = isProduction
    ? ["'self'", nonce ? `'nonce-${nonce}'` : "", CF_BEACON_SCRIPT].filter(Boolean).join(" ")
    : `'self' 'unsafe-inline' 'unsafe-eval' ${CF_BEACON_SCRIPT}`;

  // No WebAssembly, no worker and no blob: image: the site is a landing page and three legal
  // pages. A worker falls back to script-src, so the site's own scripts are all it may load.
  // In production this is the family form of the product sites: no inline event handler, no
  // inline style, fonts and pictures from the site only (every page renders with classes, and
  // the fonts and the QR picture are files). Development keeps inline styles for Next's tools.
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
