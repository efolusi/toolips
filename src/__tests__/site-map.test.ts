import { describe, expect, it } from "vitest";

import robots from "~/app/robots";
import sitemap from "~/app/sitemap";

const BASE = "https://toolips.efolusi.com";

describe("the sitemap", () => {
  const entries = sitemap();
  const urls = entries.map((e) => e.url);

  it("lists the pages that exist, once in each language", () => {
    expect(urls.sort()).toEqual(
      [
        `${BASE}/en`,
        `${BASE}/id`,
        `${BASE}/en/privacy`,
        `${BASE}/id/privacy`,
        `${BASE}/en/terms`,
        `${BASE}/id/terms`,
        `${BASE}/en/data-deletion`,
        `${BASE}/id/data-deletion`,
      ].sort(),
    );
  });

  it("does not list `/`, which only redirects, nor a page of the retired product", () => {
    expect(urls).not.toContain(BASE);
    expect(urls).not.toContain(`${BASE}/`);
    for (const url of urls) expect(url).not.toMatch(/pricing|docs|blog|status|tool\//);
  });

  it("names the other language and the language chooser as alternates of every page", () => {
    for (const entry of entries) {
      const languages = entry.alternates?.languages as Record<string, string>;
      expect(Object.keys(languages).sort()).toEqual(["en", "id", "x-default"]);
      expect(languages[entry.url.includes("/id") ? "id" : "en"]).toBe(entry.url);
    }
  });
});

describe("robots", () => {
  it("allows the whole site but the framework's error route and the health check, and names the sitemap", () => {
    const r = robots();
    expect(r.rules).toEqual([{ userAgent: "*", allow: "/", disallow: ["/_global-error", "/healthz"] }]);
    expect(r.sitemap).toBe(`${BASE}/sitemap.xml`);
  });
});
