import { NextRequest } from "next/server";
import { beforeAll, describe, expect, it, vi } from "vitest";

import nextConfig from "../../next.config.mjs";

// next.config.mjs lists the pages and the public files at build time and hands them to the middleware through env.
process.env.TOOLIPS_PAGE_PATHS = nextConfig.env!.TOOLIPS_PAGE_PATHS;
process.env.TOOLIPS_PUBLIC_FILES = nextConfig.env!.TOOLIPS_PUBLIC_FILES;

/* The CSP of a prerendered page, as the built middleware has it once scripts/csp-hashes.mjs has filled the map: the
   page's own inline scripts by hash, no nonce, every other directive as on a page rendered per request. */
const TOOLS = ["'sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='", "'sha256-BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB='"];
const NOT_FOUND = ["'sha256-CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC='"];
vi.mock("../lib/script-hashes.js", async (original) => ({
  ...(await original()),
  PAGE_SCRIPT_HASHES: { "/en/tools": TOOLS, "/id/tools": TOOLS, "/en/not-found": NOT_FOUND, "/id/not-found": NOT_FOUND },
}));

let middleware: (req: NextRequest) => Response;
let pagePolicy: (path: string) => { nonce: string | null; policy: string };
beforeAll(async () => {
  vi.stubEnv("NODE_ENV", "production");
  ({ middleware, pagePolicy } = (await import("../middleware")) as never);
});

const get = (path: string, headers: Record<string, string> = {}) => middleware(new NextRequest(new URL(`https://toolips.efolusi.com${path}`), { headers }));
const csp = (res: Response) => res.headers.get("content-security-policy") ?? "";
const scriptSrc = (policy: string) => /script-src ([^;]*)/.exec(policy)?.[1] ?? "";
const rewrite = (res: Response) => res.headers.get("x-middleware-rewrite");

describe("the landing route `/`", () => {
  it("sends a first-time Indonesian visitor to /id and everyone else to /en (307)", () => {
    expect(get("/", { "cf-ipcountry": "ID" }).headers.get("location")).toBe("https://toolips.efolusi.com/id");
    expect(get("/", { "cf-ipcountry": "US" }).headers.get("location")).toBe("https://toolips.efolusi.com/en");
    expect(get("/").status).toBe(307);
  });

  it("takes the stored choice, then the browser language, then the country, then English", () => {
    const to = (headers: Record<string, string>) => get("/", headers).headers.get("location");
    // 1. The cookie beats the browser and the country.
    expect(to({ cookie: "lang=en", "accept-language": "id-ID", "cf-ipcountry": "ID" })).toMatch(/\/en$/);
    expect(to({ cookie: "lang=id", "accept-language": "en-US", "cf-ipcountry": "US" })).toMatch(/\/id$/);
    // 2. The browser language beats the country: an English browser in Indonesia lands on English.
    expect(to({ "accept-language": "en-US,en;q=0.9", "cf-ipcountry": "ID" })).toMatch(/\/en$/);
    expect(to({ "accept-language": "id-ID,id;q=0.9", "cf-ipcountry": "US" })).toMatch(/\/id$/);
    // 3. The country decides when the browser names no language of the site.
    expect(to({ "accept-language": "fr-FR", "cf-ipcountry": "ID" })).toMatch(/\/id$/);
    // 4. Nothing known: English. An unknown cookie value is ignored.
    expect(to({})).toMatch(/\/en$/);
    expect(to({ cookie: "lang=fr" })).toMatch(/\/en$/);
  });

  it("is kept by no cache and varies by the cookie and the browser language", () => {
    const res = get("/", { "accept-language": "en-US", "cf-ipcountry": "ID" });
    expect(res.status).toBe(307);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(res.headers.get("vary")).toBe("Cookie, Accept-Language");
    expect(res.headers.get("set-cookie")).toBeNull();
  });
});

describe("a page under a language", () => {
  it("is served as built, with the policy of its own inline scripts and no nonce", () => {
    const res = get("/en/tools", { cookie: "lang=en" });
    expect(rewrite(res)).toBeNull();
    expect(scriptSrc(csp(res))).toBe(`'self' ${TOOLS.join(" ")} https://static.cloudflareinsights.com`);
    expect(csp(res)).not.toContain("'nonce-");
    // Any cache may keep it but asks again on every use, the rule of the sitemap and robots.txt.
    expect(res.headers.get("cache-control")).toBe("public, max-age=0, must-revalidate");
    expect(get("/id/tools", { cookie: "lang=id" }).headers.get("cache-control")).toBe("public, max-age=0, must-revalidate");
  });

  it("hands the render no nonce, also when the client sent one", () => {
    const res = get("/en/tools", { "x-nonce": "from-the-client" });
    expect(res.headers.get("x-middleware-request-x-nonce")).toBeNull();
    expect(res.headers.get("x-middleware-request-content-security-policy")).toBe(csp(res));
  });

  it("remembers the language being read, only when it changed, and then keeps no shared copy", () => {
    const first = get("/id/tools");
    expect(first.headers.get("set-cookie")).toMatch(/^lang=id; Path=\/; Max-Age=31536000; SameSite=Lax/);
    expect(first.headers.get("cache-control")).toBe("private, no-store");
    expect(get("/id/tools", { cookie: "lang=id" }).headers.get("set-cookie")).toBeNull();
  });

  it("that does not exist gets the 404 of that language, with status 404 and that page's policy", () => {
    const res = get("/id/nope");
    expect(rewrite(res)).toBe("https://toolips.efolusi.com/id/not-found");
    expect(res.status).toBe(404);
    expect(scriptSrc(csp(res))).toContain(NOT_FOUND[0]);
    // The 404 page itself is no page to visit.
    expect(rewrite(get("/en/not-found"))).toBe("https://toolips.efolusi.com/en/not-found");
    expect(get("/en/not-found").status).toBe(404);
  });
});

describe("a path without a language", () => {
  it("is the page in the reader's language, from that language's build, under the address typed", () => {
    expect(rewrite(get("/tools", { cookie: "lang=id" }))).toBe("https://toolips.efolusi.com/id/tools");
    expect(rewrite(get("/privacy", { "cf-ipcountry": "US" }))).toBe("https://toolips.efolusi.com/en/privacy");
    expect(scriptSrc(csp(get("/tools", { cookie: "lang=en" })))).toContain(TOOLS[0]);
  });

  it("that no page has gets the 404 of the reader's language", () => {
    const res = get("/nope.php", { cookie: "lang=id" });
    expect(rewrite(res)).toBe("https://toolips.efolusi.com/id/not-found");
    expect(res.status).toBe(404);
  });

  it("never writes the language cookie", () => {
    expect(get("/tools").headers.get("set-cookie")).toBeNull();
  });

  it("is kept by no cache: the same address answers each reader in their own language", () => {
    expect(get("/tools", { cookie: "lang=id" }).headers.get("cache-control")).toBe("private, no-store");
    expect(get("/tools", { cookie: "lang=en" }).headers.get("cache-control")).toBe("private, no-store");
    expect(get("/nope.php", { cookie: "lang=en" }).headers.get("cache-control")).toBe("private, no-store");
    expect(get("/tools", { cookie: "lang=id" }).headers.get("vary")).toBe("Cookie, Accept-Language");
  });
});

describe("files and routes that are not pages", () => {
  it.each(["/robots.txt", "/sitemap.xml", "/llms.txt", "/llms-full.txt", "/.well-known/agent-skills/index.json", "/.well-known/agent-skills/toolips/SKILL.md", "/healthz", "/og/en.png", "/samples/toolips-qr.png", "/brand/apple.svg", "/favicon.ico", "/icon.svg", "/apple-icon.png", "/manifest.webmanifest"])("%s passes through untouched", (path) => {
    const res = get(path);
    expect(rewrite(res)).toBeNull();
    expect(res.headers.get("location")).toBeNull();
    expect(res.status).toBe(200);
  });
});

describe("Next's own paths", () => {
  it.each(["/_next/nope", "/__nextjs_original-stack-frame"])("%s carries the policy of a page rendered per request", (path) => {
    const res = get(path);
    expect(rewrite(res)).toBeNull();
    expect(scriptSrc(csp(res))).toMatch(/^'self' 'nonce-[^']+' 'sha256-[^']+' https:\/\/static\.cloudflareinsights\.com$/);
    expect(csp(res)).toContain("default-src 'self'");
  });
});

describe("pagePolicy", () => {
  it("gives a path no prerendered page has a fresh nonce and the site's own script hash", () => {
    const { nonce, policy } = pagePolicy("/en/whatever");
    expect(nonce).toMatch(/^[A-Za-z0-9+/=]{24}$/);
    expect(scriptSrc(policy)).toMatch(/^'self' 'nonce-[^']+' 'sha256-[^']+' https:\/\/static\.cloudflareinsights\.com$/);
    expect(pagePolicy("/en/whatever").nonce).not.toBe(nonce);
  });

  it("gives a path that only names a property every object has the nonce policy", () => {
    for (const path of ["__proto__", "constructor", "toString", "hasOwnProperty"]) expect(pagePolicy(path).nonce, path).toMatch(/^[A-Za-z0-9+/=]{24}$/);
  });
});
