import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { experimentalSince } from "~/components/CatalogSection";
import { COMMANDS, HAND_LINES, INSTALL_LINE, SCOOP_LINES, TLS_RUN_DATE } from "~/lib/cli";
import { GUIDES } from "~/lib/docs/guides";
import { AVAILABLE_TOOLS, say } from "~/lib/facts";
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

/** What each network and web command reaches, read from the release's README; null reads a file only. */
const HOST = { en: "The host you name", id: "Host yang Anda sebut" };
const RESOLVER = { en: "Your DNS resolver, or --server", id: "Resolver DNS Anda, atau --server" };
const REACHED: Record<string, Record<Locale, string> | null> = {
  "network tls check": HOST,
  "network http show": { en: "The host you name, and its redirects", id: "Host yang Anda sebut, dan redirect-nya" },
  "network dns show": RESOLVER,
  "network dns check": { en: "Your DNS resolver, or --server, and the domain's name servers", id: "Resolver DNS Anda, atau --server, dan name server milik domain itu" },
  "network domain check": RESOLVER,
  "network domain list": { en: "crt.sh, a public certificate log", id: "crt.sh, log sertifikat publik" },
  "network email check": RESOLVER,
  "network email read": null,
  "network email test": HOST,
  "network ip list": { en: "Your local network, or the local range you name", id: "Jaringan lokal Anda, atau rentang lokal yang Anda sebut" },
  "network port list": HOST,
  "network route show": HOST,
  "web page read": HOST,
  "web page extract": HOST,
  "web page check": HOST,
  "web site list": HOST,
};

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
    // What a command printed (a <pre> block) is the command line's own English, in both languages.
    const words = readable((await page(path, lang)).replace(/<pre\b[\s\S]*?<\/pre>/g, ""));
    expect(words).toContain(dictionaries[lang].footer.tag);
    for (const phrase of [other.nav.download, other.readDocs, other.copyLabel]) expect(words).not.toContain(phrase);
  });
});

describe.each(LOCALES)("what the pages show (%s)", (lang) => {
  it("the home page and the tools page list every available tool with its command, and mark the rest Coming soon", async () => {
    for (const path of ["/", "/tools"]) {
      const markup = await page(path, lang);
      for (const tool of AVAILABLE_TOOLS) expect(markup, `${path} ${tool.cmd}`).toContain(`<code>${tool.cmd}</code>`);
      expect(readable(markup)).toContain(dictionaries[lang].chrome.soon);
    }
  });

  it("an Indonesian page says once that Toolips prints English, beside its first sample; an English page does not", async () => {
    const line = dictionaries.id.chrome.outputEnglish;
    for (const path of ["/", "/docs/first-use"]) {
      const text = readable(await page(path, lang));
      expect(text.split(line).length - 1, path).toBe(lang === "id" ? 1 : 0);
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

  it("the home page names the day of the TLS run beside it, so its count of days stays true", async () => {
    const home = readable(await page("/", lang));
    expect(home).toContain(say(lang, dictionaries[lang].home.tlsHost));
    expect(home).toContain(TLS_RUN_DATE);
  });

  it("the tools page names what each network and web command reaches, and says None only for a command that never connects", async () => {
    const markup = await page("/tools", lang);
    // The last cell of the command's row, whole.
    const cell = (path: string) => readable(`<td${markup.split("<tr").find((tr) => tr.includes(`<code>toolips ${path}</code>`))!.split("</tr>")[0]!.split("<td").at(-1)!}`).trim();
    const none = lang === "en" ? "None" : "Tidak ada";
    const connects = COMMANDS.filter((c) => c.type === "network" || c.type === "web").map((c) => c.path);
    expect(Object.keys(REACHED).sort()).toEqual([...connects].sort());
    for (const [path, reached] of Object.entries(REACHED)) expect(cell(path), path).toBe(reached?.[lang] ?? none);
    expect(cell("document pdf merge")).toBe(none);
  });

  it("the catalog says what Experimental means where it shows the badge", async () => {
    for (const path of ["/", "/tools"]) expect(readable(await page(path, lang)), path).toContain(say(lang, dictionaries[lang].catalog.experimentalNote, { since: experimentalSince(lang) }));
  });

  it("the questions' line names the docs, where its button leads", () => {
    expect(dictionaries[lang].home.faqMore).not.toMatch(/README/);
    expect(dictionaries[lang].home.faqMore).toMatch(/^(The docs|Dokumentasi) /);
  });

  it("the skill install is the person's to run, in their own terminal, and NEEDS_PERSON says so where it first shows", () => {
    const home = dictionaries[lang].home;
    expect(home.thread.confirmBody).toMatch(/NEEDS_PERSON[^.]*: (this step is for a person|langkah ini untuk orang)/);
    expect(home.faq.find((item) => item.a.includes("toolips agent skill install"))!.a).toMatch(/own terminal|terminal Anda sendiri/);
    const install = GUIDES["agent-skill"][lang].sections.find((x) => x.id === "install")!;
    expect(install.blocks.some((b) => "p" in b && b.p.includes("`NEEDS_PERSON`") && /own terminal|terminal Anda/.test(b.p))).toBe(true);
  });

  it("the download page shows how to install by hand, the check first", async () => {
    const download = readable(await page("/download", lang));
    for (const line of HAND_LINES) expect(download).toContain(line);
  });

  it("the copy field and the counters render their final value without a script", async () => {
    const home = await page("/", lang);
    expect(home).toContain(`>${AVAILABLE_TOOLS.length}<`);
    expect(home).toContain(INSTALL_LINE.replace(/&/g, "&amp;"));
  });
});

describe.each(LOCALES)("where section headings sit, in %s", (lang) => {
  /** The HTML of one section, from its opening tag to the next section. */
  const section = (markup: string, marker: string) => {
    const start = markup.lastIndexOf("<section", markup.indexOf(marker));
    expect(start, marker).toBeGreaterThanOrEqual(0);
    const end = markup.indexOf("<section", start + 1);
    return markup.slice(start, end < 0 ? undefined : end);
  };
  const before = (html: string, a: string, b: string) => {
    expect(html.indexOf(a), a).toBeGreaterThanOrEqual(0);
    expect(html.indexOf(b), b).toBeGreaterThan(html.indexOf(a));
  };

  it("home: the questions' head stands above the questions, not beside them", async () => {
    const faq = section(await page("/", lang), 'id="faq"');
    expect(faq).not.toContain("faq-split");
    before(faq, 'class="faq-head"', "ef-acc");
  });

  it("home: no section head is centred; the install block starts at the start edge", async () => {
    const home = await page("/", lang);
    expect(home).not.toMatch(/ef-section-head[^>]*data-align="center"/);
    expect(home).not.toContain("install-c");
    before(section(home, "install-block"), "ef-section-head", 'class="install-block"');
  });

  it("download: the archives head comes first, then Scoop, then the archives", async () => {
    const html = section(await page("/download", lang), 'class="scoop"');
    before(html, "ef-section-head", 'class="scoop"');
    before(html, 'class="scoop"', 'class="dl"');
  });

  it("download: the uninstall head is centred on its terminal, and only there", async () => {
    expect(section(await page("/download", lang), 'id="uninstall"')).toContain('class="faq-split uninstall-split"');
    expect(await page("/docs", lang)).not.toContain("uninstall-split");
  });

  it("docs: the docs home and a docs page set no head beside its list", async () => {
    const home = await page("/docs", lang);
    expect(home).not.toContain("faq-split");
    before(section(home, 'id="pages"'), "ef-section-head", 'class="docs-index"');
    const install = await page("/docs/install", lang);
    expect(install).not.toContain("faq-split");
    before(install, 'id="docs-title"', 'class="docs-lead"');
  });

  it("pricing: the licence card stands above its questions", async () => {
    const html = section(await page("/pricing", lang), "licence-stack");
    expect(html).not.toContain("faq-split");
    before(html, "ef-card", "ef-acc");
  });
});
