import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { isCurrent, NAV_PAGES, SiteHeader } from "~/components/SiteHeader";
import { dictionaries, type Locale } from "~/lib/i18n";

// The header is Meridian's SiteHeader with its tools as data. These tests read what it renders for Toolips: the
// order and names of the tools, the links, the language button's target, and the fold Toolips links.
const read = (path: string) => readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), "utf8");
const render = (lang: Locale, path: string) => renderToStaticMarkup(<SiteHeader lang={lang} path={path} words={dictionaries[lang].chrome} />);
const home = read("app/[lang]/page.tsx");

describe("header, by Meridian's SiteHeader", () => {
  const en = render("en", "/pricing");
  const id = render("id", "/docs/pdf");

  it("nav: Product, Pricing, Compare, Docs in both languages, no Tools and no Download link", () => {
    expect(NAV_PAGES).toEqual(["", "/pricing", "/compare", "/docs"]);
    const links = (html: string) => [...html.matchAll(/class="ef-site-header__link"[^>]*>([^<]*)</g)].map((m) => m[1]);
    expect(links(en).slice(0, 4)).toEqual(["Product", "Pricing", "Compare", "Docs"]);
    expect(links(id).slice(0, 4)).toEqual(["Produk", "Harga", "Perbandingan", "Dokumentasi"]);
    expect(Object.keys(dictionaries.en.chrome.nav)).not.toContain("tools");
  });

  it("marks the current page, also on a page under it", () => {
    expect(isCurrent("/pricing", "/pricing")).toBe(true);
    expect(isCurrent("/docs", "/docs/pdf")).toBe(true);
    expect(isCurrent("", "/docs")).toBe(false);
    expect(en).toMatch(/href="\/en\/pricing"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/en\/pricing"/);
    expect(id).toMatch(/href="\/id\/docs"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/id\/docs"/);
  });

  it("tools in order: language, theme, GitHub, then Download, all from Meridian's SiteHeaderTools", () => {
    const bar = en.slice(0, en.indexOf("ef-site-header__panel"));
    const order = ['data-slot="header-language"', 'data-slot="theme-toggle"', 'href="https://github.com/', 'href="/en/download"'].map((c) => bar.indexOf(c));
    expect(order.every((at) => at > 0)).toBe(true);
    expect([...order].sort((x, y) => x - y)).toEqual(order);
    expect(bar).toContain(">Download<");
    expect(render("id", "")).toContain(">Unduh<");
  });

  it("language: a plain link to the same page in the other language; on the 404, to its home page", () => {
    const language = (html: string) => /<a[^>]*data-slot="header-language"[^>]*>/.exec(html)?.[0] ?? "";
    expect(language(en)).toMatch(/href="\/id\/pricing"/);
    expect(language(en)).toMatch(/hrefLang="id"/i);
    expect(language(id)).toMatch(/href="\/en\/docs\/pdf"/);
    expect(language(render("en", "/not-found"))).toMatch(/href="\/id\/?"/);
  });

  it("names: home link, menu button, skip link to #main, in both languages", () => {
    // the language button's name starts with the code it shows, so a label-in-name check finds it
    const languageName = (html: string) => /data-slot="header-language"[^>]*aria-label="([^"]*)"|aria-label="([^"]*)"[^>]*data-slot="header-language"/.exec(html)?.slice(1).find(Boolean);
    expect(languageName(en)).toBe("ID, Bahasa Indonesia");
    expect(languageName(id)).toBe("EN, English");
    expect(en).toContain('aria-label="Toolips home"');
    expect(id).toContain('aria-label="Beranda Toolips"');
    expect(en).toContain("Open menu");
    expect(id).toContain("Buka menu");
    expect(en).toMatch(/href="#main"[^>]*>Skip to content</);
    expect(id).toMatch(/href="#main"[^>]*>Lewati ke konten</);
  });

  it("folds at 868 px, with the fold's stylesheet linked", () => {
    expect(en).toContain('data-fold="868"');
    expect(read("app/site-styles.ts")).toContain('import "@efolusi/meridian/site-header-folds/868.css";');
  });

  it("keeps no header styles of its own beyond the mark and the menu stroke", () => {
    const css = read("app/site.css");
    expect(css).not.toMatch(/\.(site-header|head-actions|lang-btn|icon-btn|menu-btn|theme-btn|mnav|tip)\b/);
    expect(css).toContain(".ef-site-header{--ef-site-header-menu-stroke:1.5;--ef-site-header-max:calc(var(--container-max) - 2 * var(--space-6));--ef-site-header-gutter:var(--space-6)}");
  });

  it("home page: no install button in the hero, the closing button reads Download", () => {
    const hero = home.slice(home.indexOf("<Hero"), home.indexOf("proof={", home.indexOf("<Hero")));
    expect(hero).not.toMatch(/\/download|chrome\.install/);
    expect(hero).toMatch(/actions=\{\s*<Button href="#catalog"/);
    const close = home.slice(home.indexOf('className="close-actions"'));
    expect(close).toMatch(/^[^]*?<Button href=\{page\("\/download"\)\} shape="pill" size="xl" iconLeft="download">\s*\{d\.chrome\.nav\.download\}/);
    expect(home.match(/page\("\/download"\)/g)).toHaveLength(2);
  });
});

describe("one word for one action", () => {
  const files = ["app/[lang]/page.tsx", "app/[lang]/tools/page.tsx", "app/[lang]/pricing/page.tsx", "app/[lang]/compare/page.tsx"];
  it.each(files)("%s: every control to the download page reads Download / Unduh", (file) => {
    const src = read(file);
    const controls = [...src.matchAll(/<(Button|a)\b[^>]*href=\{(?:page|localizedPath)\((?:lang, )?"\/download"\)\}[^>]*>\s*([^<]*)</g)].map((m) => m[2]!.trim());
    expect(controls.length).toBeGreaterThan(0);
    for (const label of controls) expect(label).toMatch(/^\{(d\.chrome|t)\.nav\.download\}$|^\{t\.installMore\}$/);
    expect(src).not.toMatch(/chrome\.install\b/);
  });

  it("has no Install / Pasang label left for a control", () => {
    expect(Object.keys(dictionaries.en.chrome)).not.toContain("install");
    expect(dictionaries.en.chrome.nav.download).toBe("Download");
    expect(dictionaries.id.chrome.nav.download).toBe("Unduh");
    expect(`${dictionaries.en.home.installMore} ${dictionaries.id.home.installMore}`).not.toMatch(/Install|Pasang/);
  });
});
