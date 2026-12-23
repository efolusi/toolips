import { describe, expect, it } from "vitest";

import { buildCsp, CF_BEACON_REPORT, CF_BEACON_SCRIPT, generateNonce } from "../csp";

const HASH = "'sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='";
const directives = (policy: string) => Object.fromEntries(policy.split("; ").map((d) => [d.split(" ")[0], d.slice(d.indexOf(" ") + 1)]));

describe("the Content-Security-Policy", () => {
  it("allows, in production, the site, the scripts it names and the analytics beacon, and reports to the beacon only", () => {
    const d = directives(buildCsp({ sources: [HASH], isProduction: true }));
    expect(d["script-src"]).toBe(`'self' ${HASH} ${CF_BEACON_SCRIPT}`);
    expect(d["connect-src"]).toBe(`'self' ${CF_BEACON_REPORT}`);
    expect(CF_BEACON_SCRIPT).toBe("https://static.cloudflareinsights.com");
    expect(CF_BEACON_REPORT).toBe("https://cloudflareinsights.com");
  });

  it("allows no inline or eval script, no inline handler, no inline style, no data: font or picture in production", () => {
    const policy = buildCsp({ sources: [HASH], isProduction: true });
    const d = directives(policy);
    expect(policy).not.toMatch(/unsafe-inline|unsafe-eval|strict-dynamic|data:/);
    expect(d["script-src-attr"]).toBe("'none'");
    expect(d["style-src"]).toBe("'self'");
    expect(d["font-src"]).toBe("'self'");
    expect(d["img-src"]).toBe("'self'");
    expect(d["object-src"]).toBe("'none'");
    expect(d["frame-ancestors"]).toBe("'none'");
    expect(d["base-uri"]).toBe("'self'");
    expect(d["form-action"]).toBe("'self'");
  });

  it("keeps the development policy loose enough for Next's own tools", () => {
    const d = directives(buildCsp({ sources: [HASH], isProduction: false }));
    expect(d["script-src"]).toContain("'unsafe-inline'");
    expect(d["script-src"]).toContain("'unsafe-eval'");
    expect(d["script-src"]).not.toContain(HASH);
  });

  it("makes a fresh nonce of 16 random bytes every time", () => {
    const a = generateNonce();
    expect(atob(a)).toHaveLength(16);
    expect(generateNonce()).not.toBe(a);
  });
});
