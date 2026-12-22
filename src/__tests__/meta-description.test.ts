import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import type { Metadata } from "next";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LOCALES, type Locale } from "~/lib/i18n";

// Every page, in both languages, gives search results and link previews a
// description of its own. A page added under src/app fails here until it is
// listed below, so no route can ship without one.

const APP = fileURLToPath(new URL("../app", import.meta.url));

/** Every file under src/app that renders a page. */
function pageFiles(dir = APP): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return pageFiles(path);
    return /^(page|not-found)\.tsx$/.test(entry.name) ? [relative(APP, path)] : [];
  });
}

type PageModule = { metadata?: Metadata; generateMetadata?: () => Promise<Metadata> };

/** Each page, by its file under src/app. */
const MODULES: Record<string, () => Promise<PageModule>> = {
  "data-deletion/page.tsx": () => import("../app/data-deletion/page"),
  "en/page.tsx": () => import("../app/en/page"),
  "id/page.tsx": () => import("../app/id/page"),
  "not-found.tsx": () => import("../app/not-found"),
  "privacy/page.tsx": () => import("../app/privacy/page"),
  "terms/page.tsx": () => import("../app/terms/page"),
};
const PAGES = Object.keys(MODULES);

let locale: Locale = "en";
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-locale": locale }),
  cookies: async () => ({ get: () => undefined }),
}));

/** The metadata a page module gives for the current request. */
async function metadataOf(file: string): Promise<Metadata> {
  const mod = await MODULES[file]!();
  return mod.generateMetadata ? mod.generateMetadata() : (mod.metadata ?? {});
}

describe("meta description", () => {
  beforeEach(() => {
    locale = "en";
  });

  it("covers every page under src/app", () => {
    expect(pageFiles().sort()).toEqual(PAGES);
  });

  // The landing pages have one language each; the others follow the request.
  const cases = PAGES.flatMap((file) => {
    const fixed = /^(en|id)\//.exec(file)?.[1] as Locale | undefined;
    return (fixed ? [fixed] : LOCALES).map((l) => [file, l] as const);
  });

  it.each(cases)("%s in %s has one", async (file, l) => {
    locale = l;
    const description = (await metadataOf(file)).description;
    expect(typeof description).toBe("string");
    expect((description ?? "").trim().length).toBeGreaterThanOrEqual(50);
  });

  it("differs between the two languages of a page", async () => {
    for (const file of PAGES.filter((f) => !/^(en|id)\//.test(f))) {
      locale = "en";
      const en = (await metadataOf(file)).description;
      locale = "id";
      const id = (await metadataOf(file)).description;
      expect(en, file).not.toBe(id);
    }
  });

  it("is written in <head> for every reader, not streamed into <body>", () => {
    // Next streams metadata into <body> for a browser it does not list as a
    // bot; readers that look only at <head> then find no description.
    const config = readFileSync(fileURLToPath(new URL("../../next.config.mjs", import.meta.url)), "utf8");
    expect(config).toMatch(/htmlLimitedBots: \/\.\*\//);
  });
});
