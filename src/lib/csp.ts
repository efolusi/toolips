// Content-Security-Policy construction (NFR-SEC-1). In production we emit a
// per-request nonce and drop 'unsafe-inline' from script-src, so an injected
// inline <script> won't execute (the largest open XSS-mitigation gap). Next's
// App Router reads the nonce from the request CSP header set by middleware and
// stamps it onto its own hydration/data scripts automatically; our one external
// script (/theme-init.js) is allowed by 'self'.
//
// In development we keep 'unsafe-inline'/'unsafe-eval' (Next's dev tooling emits
// un-nonced inline scripts and needs eval for source maps) and DO NOT set a
// nonce — a nonce would make browsers ignore 'unsafe-inline' and break dev.

export function generateNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

export function buildCsp(opts: { nonce?: string; isProduction: boolean }): string {
  const { nonce, isProduction } = opts;
  const scriptSrc = isProduction
    ? ["'self'", nonce ? `'nonce-${nonce}'` : ""].filter(Boolean).join(" ")
    : "'self' 'unsafe-inline' 'unsafe-eval'";

  // No WebAssembly, no worker and no blob: image: the site is a landing page and two legal
  // pages. A worker falls back to script-src, so the site's own scripts are all it may load.
  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    // style-src keeps 'unsafe-inline': the app uses React inline style objects
    // heavily and style nonces are impractical. Styles are a far weaker XSS
    // vector than scripts, which are now nonce-gated.
    "style-src 'self' 'unsafe-inline'",
    // Fonts are self-hosted via Meridian; data: covers inlined icon fonts.
    "font-src 'self' data:",
    "img-src 'self' data:",
    // The site calls nothing but its own origin: it has no form and no API.
    "connect-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join("; ");
}
