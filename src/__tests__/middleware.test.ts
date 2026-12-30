import { languageCookie } from "@efolusi/meridian/lang";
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

  it("is kept by no cache and varies by every request header the guess read: the cookie, the browser language and the country", () => {
    const res = get("/", { "accept-language": "en-US", "cf-ipcountry": "ID" });
    expect(res.status).toBe(307);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(res.headers.get("vary")).toBe("Cookie, Accept-Language, CF-IPCountry");
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("sends a reader from Indonesia who opened /en back to /en: the page stored the cookie, the root reads it", () => {
    // The /en answer itself stores nothing; the page's script writes the cookie of Meridian's rule.
    expect(get("/en/tools", { "cf-ipcountry": "ID" }).headers.get("set-cookie")).toBeNull();
    const stored = languageCookie("en", { cookie: "lang" }).split(";")[0]!;
    expect(get("/", { cookie: stored, "cf-ipcountry": "ID", "accept-language": "id-ID" }).headers.get("location")).toBe("https://toolips.efolusi.com/en");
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

  it("is the same for every reader: no Set-Cookie and the shared cache rule, whatever the cookie, browser or country", () => {
    for (const path of ["/en", "/id", "/en/tools", "/id/tools", "/id/nope"])
      for (const headers of [{} as Record<string, string>, { cookie: "lang=en" }, { cookie: "lang=id" }, { "cf-ipcountry": "ID", "accept-language": "id-ID" }]) {
        const res = get(path, headers);
        expect(res.headers.get("set-cookie"), `${path} ${JSON.stringify(headers)}`).toBeNull();
      }
    expect(get("/id/tools").headers.get("cache-control")).toBe("public, max-age=0, must-revalidate");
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

describe("an old address without a language", () => {
  it("that has a page moves for good to the English page (308), whatever the reader's cookie, browser or country", () => {
    for (const headers of [{} as Record<string, string>, { cookie: "lang=id" }, { "cf-ipcountry": "ID", "accept-language": "id-ID" }]) {
      const res = get("/pricing", headers);
      expect(res.status).toBe(308);
      expect(res.headers.get("location")).toBe("https://toolips.efolusi.com/en/pricing");
      expect(res.headers.get("set-cookie")).toBeNull();
    }
    expect(get("/docs/install?x=1").headers.get("location")).toBe("https://toolips.efolusi.com/en/docs/install?x=1");
  });

  it("that no page has gets the English 404", () => {
    const res = get("/nope.php", { cookie: "lang=id" });
    expect(rewrite(res)).toBe("https://toolips.efolusi.com/en/not-found");
    expect(res.status).toBe(404);
    expect(res.headers.get("set-cookie")).toBeNull();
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
