import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import nextConfig from "../../next.config.mjs";

// The security headers a page carries. The CSP comes from the middleware on every document: by hash for a
// prerendered page (the map scripts/csp-hashes.mjs writes after the build, stubbed here), by nonce otherwise.
// The other headers come from next.config.mjs.

const HOME = ["'sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='"];
vi.mock("../lib/script-hashes.js", async (original) => ({ ...(await original()), PAGE_SCRIPT_HASHES: { "/en": HOME, "/id/privacy": HOME } }));

/** The headers next.config.mjs puts on a path, in the order Next applies them. */
async function configHeaders(): Promise<Record<string, string>> {
  const all: Record<string, string> = {};
  for (const rule of await nextConfig.headers!()) for (const { key, value } of rule.headers) all[key] = value;
  return all;
}

describe("security headers on a page", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it.each(["/en", "/id/privacy"])("%s carries a CSP that allows its scripts by hash and lets only the analytics beacon in", async (path) => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("TOOLIPS_PAGE_PATHS", nextConfig.env!.TOOLIPS_PAGE_PATHS!);
    vi.resetModules();
    const { middleware } = await import("../middleware");
    const res = middleware(new NextRequest(new URL(path, "https://toolips.efolusi.com"), { headers: { cookie: `lang=${path.slice(1, 3)}` } }));
    const csp = res.headers.get("content-security-policy") ?? "";
    const directive = (name: string) => csp.split("; ").find((d) => d.startsWith(`${name} `)) ?? "";

    expect(directive("script-src")).toBe(`script-src 'self' ${HOME[0]} https://static.cloudflareinsights.com`);
    expect(directive("script-src-attr")).toBe("script-src-attr 'none'");
    expect(directive("connect-src")).toBe("connect-src 'self' https://cloudflareinsights.com");
    expect(directive("style-src")).toBe("style-src 'self'");
    expect(directive("frame-ancestors")).toBe("frame-ancestors 'none'");
    expect(csp).not.toContain("unsafe-inline");
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).not.toContain("strict-dynamic");
  });

  it("blocks camera, microphone, location, payment and USB, and keeps the frame, sniffing and referrer rules", async () => {
    const headers = await configHeaders();
    expect(headers["Permissions-Policy"]).toBe("camera=(), microphone=(), geolocation=(), payment=(), usb=()");
    expect(headers["X-Frame-Options"]).toBe("DENY");
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
  });

  it("sends the HTTPS rule of the zone, word for word: one year, every subdomain, no preload", async () => {
    expect((await configHeaders())["Strict-Transport-Security"]).toBe("max-age=31536000; includeSubDomains");
  });
});
