import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { NAV_PAGES, tipHidden } from "~/components/SiteHeader";
import { dictionaries } from "~/lib/i18n";

const read = (path: string) => readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), "utf8");
const header = read("components/SiteHeader.tsx");
const css = read("app/site.css");
const home = read("app/[lang]/page.tsx");

describe("header, to the product-site header standard (2026-12-26)", () => {
  const en = dictionaries.en.chrome;
  const id = dictionaries.id.chrome;
  const tool = (cls: string) => {
    const at = header.indexOf(`className="${cls}`);
    if (at < 0) return "";
    const start = header.lastIndexOf("<", at);
    const tag = header.slice(start + 1).match(/^[A-Za-z]+/)?.[0] ?? "";
    return header.slice(start, header.indexOf(`</${tag}>`, at) + tag.length + 3);
  };
  const ghLink = tool("icon-btn gh-btn");
  const themeButton = tool("icon-btn theme-btn");
  const langLink = tool("lang-btn");

  it("nav: Product, Pricing, Compare, Docs in both languages, no Tools and no Download link", () => {
    expect(NAV_PAGES).toEqual(["", "/pricing", "/compare", "/docs"]);
    expect([en.nav.home, en.nav.pricing, en.nav.compare, en.nav.docs]).toEqual(["Product", "Pricing", "Compare", "Docs"]);
    expect([id.nav.home, id.nav.pricing, id.nav.compare, id.nav.docs]).toEqual(["Produk", "Harga", "Perbandingan", "Dokumentasi"]);
    expect(Object.keys(en.nav)).not.toContain("tools");
  });

  it("the tools page keeps a link from the Product page and from the footer", () => {
    expect(home).toMatch(/<Button href=\{page\("\/tools"\)\}[^>]*>\s*\{t\.catAll\}/);
    expect(read("components/SiteFooter.tsx")).toMatch(/\[page\("\/tools"\), f\.tools\]/);
  });

  it("tools in order: language, theme, GitHub, then the filled Download button", () => {
    const order = ["lang-btn tip", "icon-btn theme-btn tip", "icon-btn gh-btn tip", "head-dl hide-s"].map((c) => header.indexOf(c));
    expect(order.every((at) => at > 0)).toBe(true);
    expect([...order].sort((x, y) => x - y)).toEqual(order);
  });

  it("language: a globe and the code it switches to; name and tooltip from the standard", () => {
    expect(langLink).toMatch(/<Icon name="globe" size=\{20\} \/>/);
    expect(langLink).toMatch(/aria-label=\{t\.otherName\}/);
    expect(langLink).toMatch(/data-tip=\{t\.otherTip\}/);
    expect([en.otherShort, en.otherName, en.otherTip]).toEqual(["ID", "Bahasa Indonesia (ID)", "Bahasa Indonesia"]);
    expect([id.otherShort, id.otherName, id.otherTip]).toEqual(["EN", "English (EN)", "English"]);
  });

  it("theme: the name is the tooltip, in both languages", () => {
    expect(themeButton).toMatch(/aria-label=\{themeName\} data-tip=\{themeName\}/);
    expect([en.themeDark, en.themeLight, id.themeDark, id.themeLight]).toEqual(["Switch to dark theme", "Switch to light theme", "Ganti ke tema gelap", "Ganti ke tema terang"]);
  });

  it("GitHub: the icon alone, named and tooltipped GitHub, to the repository", () => {
    const inner = ghLink.slice(ghLink.lastIndexOf(">", ghLink.indexOf("<Icon")) + 1, ghLink.lastIndexOf("</a>"));
    expect(inner).toMatch(/<Icon name="github" size=\{20\} \/>/);
    expect(inner.replace(/<Icon[^>]*\/>/g, "").trim()).toBe("");
    expect(ghLink).toMatch(/href=\{REPO_URL\} aria-label="GitHub" data-tip="GitHub"/);
  });

  it("menu button: Open menu / Close menu, Buka menu / Tutup menu", () => {
    expect(header).toMatch(/aria-label=\{open \? t\.menuClose : t\.menuOpen\}/);
    expect([en.menuOpen, en.menuClose, id.menuOpen, id.menuClose]).toEqual(["Open menu", "Close menu", "Buka menu", "Tutup menu"]);
  });

  it("logo name: Toolips home / Beranda Toolips; skip link text", () => {
    expect([en.home, id.home]).toEqual(["Toolips home", "Beranda Toolips"]);
    expect([en.skip, id.skip]).toEqual(["Skip to content", "Lewati ke konten"]);
  });

  it("boxes: 44 px tools with a 1 px --border-control edge and --radius-md; theme and GitHub 44 x 44; language 10 px sides", () => {
    const box = css.match(/\n\.icon-btn,\.lang-btn,\.menu-btn\{[^}]*\}/)?.[0] ?? "";
    expect(box).toMatch(/min-width:var\(--tap-min\);height:var\(--tap-min\)/);
    expect(box).toMatch(/border:1px solid var\(--border-control\)/);
    expect(box).toMatch(/border-radius:var\(--radius-md\)/);
    expect(box).toMatch(/font-size:var\(--text-sm\);font-weight:var\(--weight-semibold\)/);
    expect(css).toMatch(/\n\.icon-btn\{width:var\(--tap-min\)\}/);
    expect(css).toMatch(/\n\.lang-btn\{padding:0 10px\}/);
    expect(css).toMatch(/\n\.site-header \.head-dl\{height:var\(--tap-min\);padding-inline:var\(--space-4\);border-radius:var\(--radius-md\)\}/);
    expect(css).toMatch(/\n\.site-header \.head-dl svg\{width:var\(--icon-lg\);height:var\(--icon-lg\)\}/);
    expect(themeButton.split('"')[1]!.split(" ")).toContain("icon-btn");
  });

  it("bar 76 px; nav links 4 px apart with 10 x 14 px padding; tools 8 px apart", () => {
    expect(css).toMatch(/\n\.bar\{[^}]*min-height:calc\(var\(--space-16\) \+ var\(--space-3\)\)/);
    expect(css).toMatch(/\n\.nav-links\{display:flex;gap:var\(--space-1\)/);
    expect(css).toMatch(/\n\.nav-links a\{[^}]*padding:10px 14px/);
    expect(css).toMatch(/\n\.head-actions\{display:flex;align-items:center;gap:var\(--space-2\)/);
  });

  it("phone below 860 px: the bar keeps the logo and the menu; the menu holds the links, Download full width, then the three tools in one row", () => {
    expect(css).toMatch(/@media \(max-width:859px\)\{\.nav-links,\.head-actions>\.hide-s\{display:none\}html\.mo-js \.menu-btn\{display:inline-flex\}/);
    const mnav = header.slice(header.indexOf('<div className="mnav"'));
    const order = ["<nav", 'className="head-dl" fullWidth', '<div className="mnav-tools">{tools}</div>'].map((c) => mnav.indexOf(c));
    expect(order.every((at) => at > 0)).toBe(true);
    expect([...order].sort((x, y) => x - y)).toEqual(order);
    expect(css).toMatch(/\n\.mnav-tools\{display:flex;gap:var\(--space-2\)\}/);
    expect(css).toMatch(/\n\.mnav-tools \.hide-s\{display:inline-flex\}/);
  });

  it("tooltips on hover and keyboard focus, hoverable, hidden by Escape", () => {
    expect(css).toMatch(/\n\.tip::after\{content:attr\(data-tip\);position:absolute;top:100%;border-top:var\(--space-1\) solid transparent;background-clip:padding-box;[^}]*opacity:0/);
    expect(css.match(/\n\.tip::after\{[^}]*\}/)?.[0]).not.toMatch(/pointer-events:none/);
    expect(css).toMatch(/@media \(hover:hover\)\{\.tip:hover::after\{opacity:1\}\}/);
    expect(css).toMatch(/\n\.tip:focus-visible::after\{opacity:1\}/);
    expect(css).toMatch(/\n\.tip:not\(:hover\):not\(:focus-visible\)::after\{visibility:hidden\}/);
    expect(css).toMatch(/\n\.tip\[data-tip-off\]::after\{opacity:0;visibility:hidden\}/);
    for (const t of [langLink, themeButton, ghLink]) expect(t).toMatch(/\{\.\.\.tipEvents\}/);
    expect(header).toMatch(/if \(e\.key === "Escape"\) setTipOff\(\(hidden\) => tipHidden\(hidden, "escape"\)\)/);
    expect(header).toMatch(/"data-tip-off": tipOff \? "" : undefined/);
  });

  it("Escape holds when the pointer leaves, until focus leaves or the pointer enters again", () => {
    const run = (events: Parameters<typeof tipHidden>[1][]) => events.reduce(tipHidden, false);
    expect(run(["focus", "pointer-enter", "escape", "pointer-leave"])).toBe(true);
    expect(run(["focus", "pointer-enter", "escape", "pointer-leave", "blur"])).toBe(false);
    expect(run(["focus", "escape", "pointer-leave", "pointer-enter"])).toBe(false);
    expect(run(["escape", "focus"])).toBe(false);
  });

  it("Download: one filled button with its icon, in the bar and in the phone menu, to /<lang>/download", () => {
    const buttons = header.match(/<Button href=\{localizedPath\(lang, "\/download"\)\} size="(md|lg)" iconLeft="download"[^>]*>\s*\{t\.nav\.download\}/g) ?? [];
    expect(buttons).toHaveLength(2);
    expect(buttons.join(" ")).not.toMatch(/variant=/);
    expect([en.nav.download, id.nav.download]).toEqual(["Download", "Unduh"]);
  });

  it("the header ground is opaque in the page colour, with its bottom border: nothing shows through", () => {
    const rule = css.match(/\n\.site-header\{[^}]*\}/)?.[0] ?? "";
    expect(rule).toMatch(/background:var\(--surface-page\)/);
    expect(rule).toMatch(/border-bottom:1px solid var\(--border-default\)/);
    expect(rule).not.toMatch(/color-mix|transparent|backdrop-filter|opacity/);
  });

  it("one gap for every header tool", () => {
    expect(css).not.toMatch(/\.head-actions *> *[^{]*\{[^}]*margin/);
  });

  it("home page: no install button in the hero, the closing button reads Download, three download controls in all", () => {
    const hero = home.slice(home.indexOf("<Hero"), home.indexOf("proof={", home.indexOf("<Hero")));
    expect(hero).not.toMatch(/\/download|chrome\.install/);
    expect(hero).toMatch(/actions=\{\s*<Button href="#catalog"/);
    expect(home).not.toMatch(/chrome\.install/);
    const close = home.slice(home.indexOf('className="close-actions"'));
    expect(close).toMatch(/^[^]*?<Button href=\{page\("\/download"\)\} shape="pill" size="xl" iconLeft="download">\s*\{d\.chrome\.nav\.download\}/);
    // The header button plus the two on the page: the details link under the install line and the closing button.
    expect(home.match(/page\("\/download"\)/g)).toHaveLength(2);
    expect(home).toMatch(/page\("\/download"\)\} shape="pill" size="lg" variant="secondary" iconLeft="arrow-right">\s*\{t\.installMore\}/);
    expect(header.match(/\{t\.nav\.download\}/g)).toHaveLength(2);
  });
});

describe("one word for one action", () => {
  const files = ["app/[lang]/page.tsx", "app/[lang]/tools/page.tsx", "app/[lang]/pricing/page.tsx", "app/[lang]/compare/page.tsx", "components/SiteHeader.tsx"];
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
