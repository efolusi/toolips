import { describe, expect, it } from "vitest";

import { GET as robots } from "~/app/robots.txt/route";
import sitemap, { SITEMAP_PAGES } from "~/app/sitemap";
import { LOCALES } from "~/lib/i18n";
import { NOT_FOUND_PAGE } from "~/lib/routes.mjs";

import { PAGES, pageMeta } from "./site-pages";

// What search engines and AI assistants read from every page: a title and a description of its own, the canonical
// address of the language shown, the other language and the language chooser as alternates, and a sitemap that names
// every page with the day it changed. The new site loses nothing of the old one here.

const BASE = "https://toolips.efolusi.com";
const REAL = Object.keys(PAGES).filter((p) => p !== NOT_FOUND_PAGE);
const titleOf = (title: unknown) => String(typeof title === "object" && title && "absolute" in title ? (title as { absolute: string }).absolute : title);

describe.each(LOCALES)("every page in %s", (lang) => {
  it("has its own title, up to about 60 characters, naming toolips", async () => {
    const titles = await Promise.all(Object.keys(PAGES).map(async (p) => titleOf((await pageMeta(p, lang)).title)));
    expect(new Set(titles).size).toBe(titles.length);
    for (const title of titles) {
      expect(title, title).toMatch(/ · Toolips$/);
      expect(title.length, title).toBeLessThanOrEqual(62);
    }
  });

  it("has its own description of 50 to 160 characters", async () => {
    const descriptions = await Promise.all(Object.keys(PAGES).map(async (p) => String((await pageMeta(p, lang)).description)));
    expect(new Set(descriptions).size).toBe(descriptions.length);
    for (const d of descriptions) {
      expect(d.length, d).toBeGreaterThanOrEqual(50);
      expect(d.length, d).toBeLessThanOrEqual(160);
    }
  });

  it.each(REAL.map((p) => p || "/"))("%s names itself canonical, and en, id and x-default as alternates that point back", async (path) => {
    const page = path === "/" ? "" : path;
    const meta = await pageMeta(page, lang);
    expect(meta.alternates?.canonical).toBe(`/${lang}${page}`);
    expect(meta.alternates?.languages).toEqual({ en: `/en${page}`, id: `/id${page}`, "x-default": page || "/" });
    const other = await pageMeta(page, lang === "en" ? "id" : "en");
    expect(other.alternates?.languages).toEqual(meta.alternates?.languages);
  });

  it("the 404 is not indexed", async () => {
    expect((await pageMeta(NOT_FOUND_PAGE, lang)).robots).toMatchObject({ index: false });
  });
});

describe("the sitemap", () => {
  it("lists every real page in both languages, with the day it changed and its language alternates", () => {
    const entries = sitemap();
    expect(SITEMAP_PAGES.map((p) => (p.path === "/" ? "" : p.path)).sort()).toEqual([...REAL].sort());
    expect(entries).toHaveLength(REAL.length * 2);
    for (const entry of entries) {
      expect(String(entry.lastModified)).toMatch(/^2026-\d\d-\d\d$/);
      expect(Object.keys(entry.alternates?.languages ?? {}).sort()).toEqual(["en", "id", "x-default"]);
      expect(entry.url.startsWith(`${BASE}/en`) || entry.url.startsWith(`${BASE}/id`)).toBe(true);
    }
  });

  it("is named by robots.txt, which closes nothing public", async () => {
    const text = await robots().text();
    expect(text).toContain(`Sitemap: ${BASE}/sitemap.xml`);
    expect(text.match(/^Disallow: .+$/gm)?.every((line) => line === "Disallow: /_global-error" || line === "Disallow: /healthz")).toBe(true);
  });
});
