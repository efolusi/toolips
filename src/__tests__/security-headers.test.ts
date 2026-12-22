import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import nextConfig from "../../next.config.mjs";

// The two security headers a rendered page carries, as the sibling product sites set them. The
// CSP comes from the middleware on every document; the Permissions-Policy from next.config.mjs.

/** The headers next.config.mjs puts on a path, in the order Next applies them. */
async function configHeaders(path: string): Promise<Record<string, string>> {
  const rules = await nextConfig.headers!();
  const all: Record<string, string> = {};
  for (const rule of rules) {
    if (rule.source !== "/:path*" && rule.source !== path) continue;
    for (const { key, value } of rule.headers) all[key] = value;
  }
  return all;
}

describe("security headers on a rendered page", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it.each(["/en", "/id/privacy"])("%s keeps a strict CSP that lets only the analytics beacon in", async (path) => {
    vi.stubEnv("NODE_ENV", "production");
    vi.resetModules();
    const { middleware } = await import("../middleware");
    const res = middleware(new NextRequest(new URL(path, "https://toolips.efolusi.com")));
    const csp = res.headers.get("content-security-policy") ?? "";
    const directive = (name: string) => csp.split("; ").find((d) => d.startsWith(`${name} `)) ?? "";

    expect(directive("script-src")).toMatch(/^script-src 'self' 'nonce-[^']+' https:\/\/static\.cloudflareinsights\.com$/);
    expect(directive("connect-src")).toBe("connect-src 'self' https://cloudflareinsights.com");
    expect(csp).not.toContain("unsafe-inline");
    expect(csp).not.toContain("unsafe-eval");
  });

  it("blocks camera, microphone, location, payment and USB, as the sibling sites do", async () => {
    expect((await configHeaders("/en"))["Permissions-Policy"]).toBe(
      "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    );
  });
});
