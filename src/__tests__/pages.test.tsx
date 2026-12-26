import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { INSTALL_LINE, SCOOP_LINES } from "~/lib/cli";
import { AVAILABLE_TOOLS } from "~/lib/facts";
import { dictionaries, LOCALES, type Locale } from "~/lib/i18n";
import { pagePaths } from "~/lib/page-paths.mjs";

import { PAGES, readable, renderPage } from "./site-pages";

// Every page of the site in both languages, as the build prerenders it.

const APP = fileURLToPath(new URL("../app", import.meta.url));
const cases = Object.keys(PAGES).flatMap((path) => LOCALES.map((lang) => [path || "/", lang] as const));
const html = new Map<string, string>();
async function page(path: string, lang: Locale): Promise<string> {
  const key = `${lang}${path}`;
  if (!html.has(key)) html.set(key, await renderPage(path === "/" ? "" : path, lang));
  return html.get(key)!;
}

/** Where every link of a page leads. */
const hrefs = (markup: string) => [...markup.matchAll(/<a\b[^>]*\shref="([^"]*)"/g)].map((m) => m[1]!.replace(/&amp;/g, "&"));

/** Every link outside the site that a page may hold: the source of the command line and its release files, and the
    company's two mailboxes the legal text names. */
const OUTSIDE = /^(?:https:\/\/github\.com\/sgnd\/toolips(?:[/#].*)?|mailto:(?:hi|security)@efolusi\.com)$/;

describe("the list of pages", () => {
  it("is every page under src/app/[lang]", () => {
    expect(Object.keys(PAGES).sort()).toEqual(pagePaths(APP));
  });
});

describe.each(cases)("%s in %s", (path, lang) => {
  it("has one h1, one <main id=main>, and headings that never skip a level", async () => {
    const markup = await page(path, lang);
    expect(markup.match(/<h1\b/g), "one h1").toHaveLength(1);
    expect(markup.match(/<main\b[^>]*id="main"[^>]*tabindex="-1"/gi), "one main").toHaveLength(1);
    const levels = [...markup.replace(/<svg[\s\S]*?<\/svg>/g, "").matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
    for (let i = 1; i < levels.length; i++) expect(levels[i]! - levels[i - 1]!, `h${levels[i - 1]} then h${levels[i]}`).toBeLessThanOrEqual(1);
  });

  it("links only to its own language's pages, an anchor on them, or the command line's source", async () => {
    const own = new Set(pagePaths(APP).filter((p) => p !== "/not-found").map((p) => `/${lang}${p}`));
    for (const href of hrefs(await page(path, lang))) {
      if (href.startsWith("#")) continue;
      if (href.startsWith("/")) {
        const [target] = href.split("#");
        // The language switch leads to the same page in the other language.
        const switched = target!.startsWith(`/${lang === "en" ? "id" : "en"}`);
        if (!switched) expect(own.has(target!), href).toBe(true);
        else expect(target, `the language switch leads to a page, not a 404: ${href}`).not.toMatch(/not-found/);
        continue;
      }
      expect(href, href).toMatch(OUTSIDE);
    }
  });

  it("gives every picture a text: alt on <img>, a name on every drawing", async () => {
    const markup = await page(path, lang);
    for (const img of markup.match(/<img\b[^>]*>/g) ?? []) expect(img, img).toMatch(/\salt="/);
    for (const svg of markup.match(/<svg\b[^>]*role="img"[^>]*>/g) ?? []) expect(svg, svg.slice(0, 80)).toMatch(/aria-label="[^"]{20,}"/);
  });

  it("writes no inline style: the production policy refuses them", async () => {
    expect((await page(path, lang)).match(/\sstyle="[^"]*"/g)).toBeNull();
  });

  it("is in its own language: the other language's words never show", async () => {
    const other = dictionaries[lang === "en" ? "id" : "en"].chrome;
    const words = readable(await page(path, lang));
    expect(words).toContain(dictionaries[lang].footer.tag);
    for (const phrase of [other.install, other.readDocs, other.copyLabel]) expect(words).not.toContain(phrase);
  });
});

describe.each(LOCALES)("what the pages show (%s)", (lang) => {
  it("the home page and the tools page list every available tool with its command, and mark the rest Coming soon", async () => {
    for (const path of ["/", "/tools"]) {
      const markup = await page(path, lang);
      for (const tool of AVAILABLE_TOOLS) expect(markup, `${path} ${tool.cmd}`).toContain(`<code class="ef-integrations__code">${tool.cmd}</code>`);
      expect(readable(markup)).toContain(dictionaries[lang].chrome.soon);
    }
  });

  it("the install line is the README's, on the home page and the download page; Scoop is on the download page", async () => {
    for (const path of ["/", "/download"]) expect(await page(path, lang), path).toContain(INSTALL_LINE.replace(/&/g, "&amp;"));
    const download = await page("/download", lang);
    for (const line of SCOOP_LINES) expect(download).toContain(line);
  });

  it("the FAQ has every answer in the HTML, so it reads without a script", async () => {
    const home = readable(await page("/", lang));
    for (const item of dictionaries[lang].home.faq) expect(home).toContain(item.q);
    expect((await page("/", lang)).match(/data-slot="accordion-content"/g)).toHaveLength(dictionaries[lang].home.faq.length);
  });

  it("the copy field and the counters render their final value without a script", async () => {
    const home = await page("/", lang);
    expect(home).toContain(`>${AVAILABLE_TOOLS.length}<`);
    expect(home).toContain(INSTALL_LINE.replace(/&/g, "&amp;"));
  });
});
