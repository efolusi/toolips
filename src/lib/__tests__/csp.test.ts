import { describe, expect, it } from "vitest";

import { buildCsp, generateNonce } from "../csp";

// The policy is the contract with the browser, so the production policy is pinned whole: a change
// to it shows up here and is made on purpose.

describe("the Content-Security-Policy", () => {
  it("is, in production, the family form: the site's own origin, a nonce for scripts, the analytics beacon, no inline handler or style", () => {
    // The family form of the product sites, with the per-request nonce in place of 'unsafe-inline'
    // while these pages are rendered per request (a nonce is the stricter of the two).
    expect(buildCsp({ nonce: "abc123", isProduction: true })).toBe(
      [
        "default-src 'self'",
        "script-src 'self' 'nonce-abc123' https://static.cloudflareinsights.com",
        "script-src-attr 'none'",
        "style-src 'self'",
        "font-src 'self'",
        "img-src 'self'",
        "connect-src 'self' https://cloudflareinsights.com",
        "frame-ancestors 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "object-src 'none'",
      ].join("; "),
    );
  });

  it("allows no inline or eval script in production", () => {
    const csp = buildCsp({ nonce: generateNonce(), isProduction: true });
    const scriptSrc = csp.split("; ").find((d) => d.startsWith("script-src ")) ?? "";
    expect(scriptSrc).not.toContain("unsafe-inline");
    expect(scriptSrc).not.toContain("unsafe-eval");
  });

  it.each([
    ["production", { nonce: "abc123", isProduction: true }],
    ["development", { isProduction: false }],
  ])("leaves out what the site does not use: WebAssembly, workers and blob: pictures (%s)", (_name, options) => {
    const csp = buildCsp(options);
    expect(csp).not.toContain("wasm-unsafe-eval");
    expect(csp).not.toContain("worker-src");
    expect(csp).not.toContain("blob:");
  });

  it("allows no inline style, no data: font or picture, and no inline event handler in production", () => {
    const csp = buildCsp({ nonce: generateNonce(), isProduction: true });
    expect(csp).toContain("script-src-attr 'none'");
    expect(csp).not.toMatch(/style-src[^;]*unsafe-inline/);
    expect(csp).not.toContain("data:");
  });

  it("keeps the development policy loose enough for Next's own tools, and without a nonce", () => {
    // A nonce would make a browser ignore 'unsafe-inline', which Next's dev tools need.
    const csp = buildCsp({ isProduction: false });
    expect(csp).toContain("script-src 'self' 'unsafe-inline' 'unsafe-eval' https://static.cloudflareinsights.com");
    expect(csp).not.toContain("nonce-");
  });

  it("makes a fresh nonce of 16 random bytes every time", () => {
    const a = generateNonce();
    const b = generateNonce();
    expect(a).not.toBe(b);
    expect(atob(a)).toHaveLength(16);
  });
});
