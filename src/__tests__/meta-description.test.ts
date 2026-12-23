import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { LOCALES } from "~/lib/i18n";
import { pagePaths } from "~/lib/page-paths.mjs";

import { PAGES, pageMeta } from "./site-pages";

// Every page, in both languages, gives search results and link previews a description and a title of its own. A
// page added under src/app/[lang] fails the first test until src/__tests__/site-pages.tsx lists it, so no route can
// ship without one.

const APP = fileURLToPath(new URL("../app", import.meta.url));
const cases = Object.keys(PAGES).flatMap((path) => LOCALES.map((lang) => [path || "/", lang] as const));

describe("meta description", () => {
  it("covers every page under src/app/[lang]", () => {
    expect(Object.keys(PAGES).sort()).toEqual(pagePaths(APP));
  });

  it.each(cases)("%s in %s has one, and a title that names toolips", async (path, lang) => {
    const meta = await pageMeta(path === "/" ? "" : path, lang);
    expect(typeof meta.description).toBe("string");
    expect((meta.description ?? "").trim().length).toBeGreaterThanOrEqual(50);
    const title = typeof meta.title === "object" && meta.title && "absolute" in meta.title ? meta.title.absolute : meta.title;
    expect(String(title)).toMatch(/ · toolips$/i);
  });

  it("differs between the two languages of a page", async () => {
    for (const path of Object.keys(PAGES)) {
      const [en, id] = await Promise.all(LOCALES.map((lang) => pageMeta(path, lang)));
      expect(en!.description, path).not.toBe(id!.description);
    }
  });

  it("is written in <head> for every reader, not streamed into <body>", () => {
    // Next streams metadata into <body> for a browser it does not list as a bot; readers that look only at <head>
    // then find no description.
    const config = readFileSync(fileURLToPath(new URL("../../next.config.mjs", import.meta.url)), "utf8");
    expect(config).toMatch(/htmlLimitedBots: \/\.\*\//);
  });
});
