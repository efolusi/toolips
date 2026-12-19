import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LandingMain } from "~/components/Landing";
import { navLinks, SiteFooter } from "~/components/SiteNav";
import {
  AGENT_LINE,
  AGENT_SKILL_URL,
  CHANGELOG_URL,
  CHECKED_RELEASE,
  GROUPS,
  INSTALL_LINE,
  LATEST_RELEASE_URL,
  LICENSE_NAME,
  LICENSE_URL,
  RELEASES_URL,
  REPO_URL,
  ROW_COMMANDS,
} from "~/lib/cli";
import { dictionaries, LOCALES, type Locale } from "~/lib/i18n";

const html = (locale: Locale) => renderToStaticMarkup(<LandingMain locale={locale} />);
const footer = (locale: Locale) => renderToStaticMarkup(<SiteFooter locale={locale} />);

/** The text a reader sees: tags gone (a <wbr> and a <span> add no space), entities decoded. */
const text = (markup: string) =>
  markup
    .replace(/<wbr\/?>|<\/?span[^>]*>/g, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();

const hrefs = (markup: string) => [...markup.matchAll(/<a\s[^>]*href="([^"]*)"/g)].map((m) => m[1] ?? "");
const ids = (markup: string) => [...markup.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1] ?? "");
const headings = (markup: string) =>
  [...markup.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));

describe.each(LOCALES)("the landing page (%s)", (lang) => {
  const page = html(lang);
  const t = dictionaries[lang];

  it("has one h1 and never skips a heading level", () => {
    const levels = headings(page);
    expect(levels.filter((n) => n === 1)).toHaveLength(1);
    expect(levels[0]).toBe(1);
    levels.forEach((n, i) => {
      if (i > 0) expect(n - (levels[i - 1] ?? 0), `heading ${i}`).toBeLessThanOrEqual(1);
    });
  });

  it("leads with the install line, the check that it worked and the release it was checked on", () => {
    expect(text(page)).toContain(INSTALL_LINE);
    expect(text(page)).toContain("$ toolips version");
    expect(page.indexOf('id="install"')).toBeLessThan(page.indexOf('id="commands"'));
    expect(text(page)).toContain(`Toolips ${CHECKED_RELEASE}`);
  });

  it("has every section the header and the footer jump to", () => {
    for (const id of ["install", "commands", "private", "agents", "faq"]) expect(ids(page), id).toContain(id);
  });

  it("shows every command of every row, as typed", () => {
    const body = text(page);
    for (const group of GROUPS) {
      for (const id of group.rows) {
        for (const line of ROW_COMMANDS[id]) expect(body, line).toContain(`$ ${line}`);
      }
    }
    expect(body).toContain(`$ ${AGENT_LINE}`);
  });

  it("links only to this language's pages, the toolips repository and efolusi.com", () => {
    const allowed = [REPO_URL, RELEASES_URL, LATEST_RELEASE_URL, LICENSE_URL, CHANGELOG_URL, AGENT_SKILL_URL];
    for (const href of hrefs(page)) {
      const ok = allowed.includes(href) || href === `/${lang}` || href.startsWith(`/${lang}#`);
      expect(ok, `${lang}: ${href}`).toBe(true);
    }
    // And each of them lands somewhere: a jump goes to a section that exists.
    for (const href of hrefs(page).filter((h) => h.includes("#"))) {
      expect(ids(page), href).toContain(href.split("#")[1]);
    }
  });

  it("names its commands in a group with a name, and puts no label on a <pre>", () => {
    expect(page).not.toMatch(/<pre[^>]*aria-label/);
    const groups = [...page.matchAll(/<div class="lp-cmd" role="group" aria-label="([^"]+)"/g)].map((m) => m[1]);
    // The install block, six rows and the agent block.
    expect(groups).toHaveLength(1 + GROUPS.flatMap((g) => g.rows).length + 1);
    expect(new Set(groups).size).toBe(groups.length);
  });

  it("hides the prompt of a command from a screen reader", () => {
    const prompts = [...page.matchAll(/<span class="lp-prompt"([^>]*)>/g)];
    expect(prompts.length).toBeGreaterThan(10);
    for (const [, attrs] of prompts) expect(attrs).toContain('aria-hidden="true"');
  });

  it("breaks a command only at a space: every word is one unbreakable span", () => {
    const line = ROW_COMMANDS.pages[1] ?? "";
    for (const word of line.split(" ")) expect(page).toContain(`<span class="lp-word">${word.replace(/&/g, "&amp;")}</span>`);
  });

  it("has no backtick left on the page", () => {
    expect(text(page)).not.toContain("`");
  });

  it("says its release and licence from the one place that knows them", () => {
    expect(text(page)).toContain(`Release ${CHECKED_RELEASE}`.replace("Release", lang === "en" ? "Release" : "Rilis"));
    expect(text(page)).toContain(LICENSE_NAME);
  });

  it("has a digit nowhere outside a command, a release, a licence and the checksum name", () => {
    const prose = text(page.replace(/<pre[\s\S]*?<\/pre>/g, " "))
      .replace(new RegExp(CHECKED_RELEASE.replace(/\./g, "\\."), "g"), "")
      .replace(LICENSE_NAME, "")
      .replace(/SHA-256/g, "");
    // The inline code of a sentence is a command or a path, which may carry a digit.
    const withoutCode = prose.replace(/(--?[a-z][a-z-]*|\bholiday\/\*\.jpg)/g, "");
    expect(withoutCode).not.toMatch(/\d/);
  });

  it("has the same structure as the other language", () => {
    const other = html(lang === "en" ? "id" : "en");
    expect(ids(other).sort()).toEqual(ids(page).sort());
    expect(headings(other)).toEqual(headings(page));
    expect(hrefs(other).map((h) => h.replace(/^\/(en|id)/, ""))).toEqual(hrefs(page).map((h) => h.replace(/^\/(en|id)/, "")));
    const commandSpans = (markup: string) => [...markup.matchAll(/<span class="lp-word">([^<]*)<\/span>/g)].map((m) => m[1]);
    expect(commandSpans(other).length).toBeGreaterThan(40);
  });

  it("writes its accessible names in the language of the page", () => {
    const labels = (markup: string) => [...markup.matchAll(/aria-label="([^"]*)"/g)].map((m) => m[1] ?? "");
    const mine = labels(page);
    expect(mine.length).toBeGreaterThan(5);
    if (lang === "id") {
      const english = new Set(labels(html("en")));
      // The same word is allowed to be the same in both languages ("GitHub"); a sentence is not.
      for (const label of mine) if (label.includes(" ")) expect(english.has(label), label).toBe(false);
    }
    expect(t.htmlLang).toBe(lang);
  });
});

describe.each(LOCALES)("the header and the footer (%s)", (lang) => {
  const page = html(lang);
  const t = dictionaries[lang];

  it("jump to sections the page has, under their own language", () => {
    const links = navLinks(t, lang);
    expect(links.map((l) => l.key)).toEqual(["commands", "private", "agents", "faq"]);
    for (const link of links) {
      expect(link.href).toBe(`/${lang}#${link.key}`);
      expect(ids(page), link.key).toContain(link.key);
      expect(link.label.length).toBeGreaterThan(0);
    }
  });

  it("has a footer whose links go to this page's sections, the repository and the legal pages", () => {
    const f = footer(lang);
    expect(hrefs(f).sort()).toEqual(
      [
        `/${lang}#commands`,
        `/${lang}#install`,
        `/${lang}#agents`,
        REPO_URL,
        RELEASES_URL,
        CHANGELOG_URL,
        LICENSE_URL,
        `/${lang}/privacy`,
        `/${lang}/terms`,
        "https://efolusi.com",
        `/${lang}`,
      ].sort(),
    );
    for (const href of hrefs(f).filter((h) => h.includes("#"))) expect(ids(page)).toContain(href.split("#")[1]);
  });

  it("names its columns with headings that follow the page's last heading level", () => {
    const f = footer(lang);
    expect(headings(f)).toEqual([2, 2, 2]);
    expect(f).not.toMatch(/<h4/);
  });
});

// The page may promise only what runs. These are the things the earlier hosted site sold or linked to.
// Only the one FAQ entry that explains what happened to it, and the note on the legal pages, may name them.
describe.each(LOCALES)("what the page does not say (%s)", (lang) => {
  const RETIRED = {
    en: /sign[ -]?(in|up)|log[ -]?in|\baccounts?\b|pricing|\bprices?\b|\bpro\b|subscri|checkout|\bpay(ment)?s?\b|\bapi\b|\bmcp\b|\brest\b|\bcloud\b|hosted|web tools?|free tier|upgrade|toolips\.xyz|my\.efolusi/i,
    id: /\bmasuk\b|daftar akun|\bakun\b|harga|\bpro\b|langganan|pembayaran|\bapi\b|\bmcp\b|\bcloud\b|layanan daring|dihosting|alat web|paket|toolips\.xyz|my\.efolusi/i,
  } as const;
  const NEGATED = { en: /\bno account\b/gi, id: /\btanpa akun\b/gi } as const;
  const t = dictionaries[lang];

  // The one FAQ entry that explains what happened. It may name the retired things; nothing else may.
  const ENTRY = { en: /^What happened to the Toolips website/, id: /^Apa yang terjadi pada situs web Toolips/ } as const;
  const explanation = t.faq.items.filter((item) => ENTRY[lang].test(item.q));

  it("names none of them on the landing page, apart from the one entry that explains them", () => {
    expect(explanation).toHaveLength(1);
    let page = text(html(lang)).replace(NEGATED[lang], "");
    for (const item of explanation) page = page.replace(item.q, "").replace(item.a, "");
    expect(page.match(RETIRED[lang])).toBeNull();
  });

  it("names none of them in the footer or the header's labels", () => {
    const labels = [...navLinks(t, lang).map((l) => l.label), t.nav.github, t.nav.install, text(footer(lang))].join(" ");
    expect(labels.match(RETIRED[lang])).toBeNull();
  });

  it("explains what happened to the hosted site in that one entry, and says it is not available", () => {
    const naming = t.faq.items.filter((item) => RETIRED[lang].test(item.q) || RETIRED[lang].test(item.a));
    expect(naming).toEqual(explanation);
    expect(explanation[0]?.a).toMatch(lang === "en" ? /not available/ : /tidak tersedia/);
  });

  it("has a link, a button or a nav item to none of the retired places", () => {
    const all = [...hrefs(html(lang)), ...hrefs(footer(lang)), ...navLinks(t, lang).map((l) => l.href)];
    for (const href of all) {
      expect(href, href).not.toMatch(/toolips\.xyz|my\.efolusi|\/pricing|\/docs|\/blog|\/status|\/tool\/|\/account|\/sign-in|\/api\b/);
    }
  });
});
