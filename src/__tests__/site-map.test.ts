import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { GET as robots } from "~/app/robots.txt/route";
import sitemap from "~/app/sitemap";
import { NOT_FOUND_PAGE } from "~/lib/routes.mjs";
import { pagePaths } from "~/lib/page-paths.mjs";

const APP = fileURLToPath(new URL("../app", import.meta.url));

const BASE = "https://toolips.efolusi.com";

describe("the sitemap", () => {
  const entries = sitemap();
  const urls = entries.map((e) => e.url);

  it("lists every page under src/app/[lang] but the 404, once in each language", () => {
    const pages = pagePaths(APP).filter((p) => p !== NOT_FOUND_PAGE);
    expect(urls.sort()).toEqual(pages.flatMap((p) => [`${BASE}/en${p}`, `${BASE}/id${p}`]).sort());
  });

  it("does not list `/`, which only redirects, nor a page of the retired product", () => {
    expect(urls).not.toContain(BASE);
    expect(urls).not.toContain(`${BASE}/`);
    // `/docs/status` is the page of the command `toolips status`, not a page of the retired product.
    for (const url of urls) expect(url).not.toMatch(/\/(?:en|id)\/(?:blog|account|status)(?:\/|$)|not-found/);
  });

  it("names the other language and the language chooser as alternates of every page", () => {
    for (const entry of entries) {
      const languages = entry.alternates?.languages as Record<string, string>;
      expect(Object.keys(languages).sort()).toEqual(["en", "id", "x-default"]);
      expect(languages[entry.url.includes("/id") ? "id" : "en"]).toBe(entry.url);
      // x-default is the root, the one address that picks a language, on every page.
      expect(languages["x-default"]).toBe(BASE);
    }
  });
});

describe("robots", () => {
  it("allows the whole site but the framework's error route and the health check, and names the sitemap", async () => {
    const text = await robots().text();
    expect(text).toContain("User-agent: *\nAllow: /\nDisallow: /_global-error\nDisallow: /healthz\n");
    expect(text).toContain(`Sitemap: ${BASE}/sitemap.xml`);
  });
});
