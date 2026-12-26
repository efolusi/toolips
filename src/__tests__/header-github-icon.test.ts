import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { NAV_PAGES, tipHidden } from "~/components/SiteHeader";
import { dictionaries } from "~/lib/i18n";

const read = (path: string) => readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), "utf8");
const header = read("components/SiteHeader.tsx");
const css = read("app/site.css");
const home = read("app/[lang]/page.tsx");
/** The GitHub link of the header bar, from its <a to its </a>. */
const ghLink = (() => {
  const at = header.indexOf('className="icon-btn gh-btn');
  if (at < 0) return "";
  return header.slice(header.lastIndexOf("<a", at), header.indexOf("</a>", at) + 4);
})();
const themeButton = header.match(/<button className="([^"]*theme-btn[^"]*)"/)?.[1] ?? "";

describe("header GitHub control", () => {
  it("is the icon alone: no word inside the link", () => {
    expect(ghLink).not.toBe("");
    // The opening tag ends at the last ">" before the icon (its handlers hold "=>" too).
    const inner = ghLink.slice(ghLink.lastIndexOf(">", ghLink.indexOf("<Icon")) + 1, ghLink.lastIndexOf("</a>"));
    expect(inner).toMatch(/<Icon name="github" size=\{20\} \/>/);
    expect(inner.replace(/<Icon[^>]*\/>/g, "").trim()).toBe("");
  });

  it("has an accessible name, a tooltip text and the repo link", () => {
    expect(ghLink).toMatch(/aria-label="GitHub"/);
    expect(ghLink).toMatch(/data-tip="GitHub"/);
    expect(ghLink).toMatch(/href=\{REPO_URL\}/);
  });

  it("shares the theme button's box class and icon size", () => {
    expect(themeButton.split(" ")).toContain("icon-btn");
    expect(ghLink).toMatch(/className="icon-btn /);
    expect(header).toMatch(/<Icon name="moon" size=\{20\}/);
  });

  it("shows its tooltip on keyboard focus, not on hover alone", () => {
    expect(css).toMatch(/\.gh-btn::after\{content:attr\(data-tip\)[^}]*opacity:0/);
    expect(css).toMatch(/\n\.gh-btn:focus-visible::after\{opacity:1\}/);
    expect(css).toMatch(/@media \(hover:hover\)\{\.gh-btn:hover::after\{opacity:1\}\}/);
  });

  it("grows to the 44 px tap size on a phone with the other header tools", () => {
    expect(css).toMatch(/@media \(pointer:coarse\),\(max-width:760px\)\{\.icon-btn,[^{]*\{min-width:var\(--tap-min\);height:var\(--tap-min\)\}\}/);
  });

  it("hides the tooltip on Escape and shows it again on a new hover or focus", () => {
    expect(tipHidden(false, "escape")).toBe(true);
    expect(tipHidden(true, "pointer-enter")).toBe(false);
    expect(tipHidden(true, "focus")).toBe(false);
    expect(tipHidden(false, "pointer-leave")).toBe(false);
    expect(header).toMatch(/if \(e\.key === "Escape"\) setTipOff\(\(hidden\) => tipHidden\(hidden, "escape"\)\)/);
    expect(ghLink).toMatch(/data-tip-off=\{tipOff \? "" : undefined\}/);
    expect(ghLink).toMatch(/onMouseEnter=\{\(\) => tip\("pointer-enter"\)\}/);
    expect(ghLink).toMatch(/onFocus=\{\(\) => tip\("focus"\)\}/);
    expect(css).toMatch(/\n\.gh-btn\[data-tip-off\]::after\{opacity:0;visibility:hidden\}/);
  });

  it("stays hidden after Escape when the pointer leaves, until focus leaves or the pointer enters again", () => {
    const run = (events: Parameters<typeof tipHidden>[1][]) => events.reduce(tipHidden, false);
    expect(run(["focus", "pointer-enter", "escape", "pointer-leave"])).toBe(true);
    expect(run(["focus", "pointer-enter", "escape", "pointer-leave", "blur"])).toBe(false);
    expect(run(["focus", "escape", "pointer-leave", "pointer-enter"])).toBe(false);
    expect(ghLink).toMatch(/onMouseLeave=\{\(\) => tip\("pointer-leave"\)\}/);
    expect(ghLink).toMatch(/onBlur=\{\(\) => tip\("blur"\)\}/);
  });

  it("is hoverable: it takes the pointer and the gap to the icon is part of it", () => {
    const after = css.match(/\.gh-btn::after\{[^}]*\}/)?.[0] ?? "";
    expect(after).not.toMatch(/pointer-events:none/);
    expect(after).toMatch(/top:100%;border-top:var\(--space-1\) solid transparent;background-clip:padding-box/);
    expect(css).toMatch(/\n\.gh-btn:not\(:hover\):not\(:focus-visible\)::after\{visibility:hidden\}/);
  });

  it("has no Download nav link: the filled Download button in the bar and the phone menu leads there", () => {
    expect(NAV_PAGES).toEqual(["", "/tools", "/pricing", "/compare", "/docs"]);
    expect(header).not.toMatch(/\{t\.install\}/);
    const buttons = header.match(/<Button href=\{localizedPath\(lang, "\/download"\)\} shape="pill" size="(md|lg)" iconLeft="download"[^>]*>\s*\{t\.nav\.download\}/g) ?? [];
    expect(buttons).toHaveLength(2);
    expect(buttons.join(" ")).not.toMatch(/variant=/);
    expect(dictionaries.en.chrome.nav.download).toBe("Download");
    expect(dictionaries.id.chrome.nav.download).toBe("Unduh");
  });

  it("keeps one gap between the nav links", () => {
    expect(css).toMatch(/\n\.nav-links\{display:flex;gap:var\(--space-1\)/);
  });

  it("keeps one gap for every header tool", () => {
    const actions = css.match(/\.head-actions\{[^}]*\}/)?.[0] ?? "";
    expect(actions).toMatch(/gap:var\(--space-2\)/);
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
