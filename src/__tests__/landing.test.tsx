import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LandingMain } from "~/components/Landing";
import { navLinks, SiteFooter } from "~/components/SiteNav";
import {
  AGENT_LINE,
  AGENT_SKILL_URL,
  CHANGELOG_URL,
  INSTALL_LINE,
  LICENSE_NAME,
  LICENSE_URL,
  RELEASES_URL,
  REPO_URL,
  SAMPLE_QR,
  SAMPLES,
  TRACKS,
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
const headings = (markup: string) => [...markup.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));

/** The markup of every element marked planned, and the page with those elements taken out. */
function split(markup: string): { planned: string; rest: string } {
  let planned = "";
  let rest = markup;
  // Planned blocks are <div data-state="planned">; none holds another <div> that closes early.
  for (;;) {
    const start = rest.search(/<div[^>]*data-state="planned"/);
    if (start < 0) break;
    let depth = 0;
    let i = start;
    const tag = /<(\/?)div\b[^>]*>/g;
    tag.lastIndex = start;
    for (let m = tag.exec(rest); m; m = tag.exec(rest)) {
      depth += m[1] ? -1 : 1;
      if (depth === 0) {
        i = m.index + m[0].length;
        break;
      }
    }
    planned += rest.slice(start, i);
    rest = rest.slice(0, start) + rest.slice(i);
  }
  return { planned, rest };
}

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

  it("leads with the end goal, then the install line marked as working today", () => {
    const body = text(page);
    expect(body.indexOf(t.hero.title)).toBe(0);
    expect(body).toContain(INSTALL_LINE);
    expect(body).toContain("$ toolips version");
    const install = page.slice(page.indexOf('id="install"'));
    expect(install.indexOf(t.state.today)).toBeLessThan(install.indexOf("<pre"));
    expect(page.indexOf('id="install"')).toBeLessThan(page.indexOf('id="runs"'));
  });

  it("has every section the header jumps to, plus the install block", () => {
    for (const id of ["install", "runs", "agents", "roadmap", "faq"]) expect(ids(page), id).toContain(id);
  });

  it("shows real output: every recorded run, as typed and as printed", () => {
    const body = text(page);
    for (const run of Object.values(SAMPLES)) {
      expect(body, run.command).toContain(`$ ${run.command}`);
      // Each printed line is an element of its own (src/__tests__/run-boxes.test.tsx), so compare line by line.
      for (const line of run.output.split("\n")) expect(body, run.command).toContain(text(line.replace(/&/g, "&amp;").replace(/</g, "&lt;")));
    }
    expect(Object.keys(SAMPLES)).toHaveLength(7);
  });

  it("shows the QR code the release wrote, at its own size, with alt text in this language", () => {
    expect(page).toContain(`src="${SAMPLE_QR.src}"`);
    expect(page).toContain(`width="${SAMPLE_QR.width}" height="${SAMPLE_QR.height}"`);
    expect(page).toContain(`alt="${t.hero.qrAlt}"`);
  });

  it("lets a keyboard scroll every output box: each one takes focus and sits in a named group", () => {
    const boxes = [...page.matchAll(/<div class="tl-run" role="group" aria-label="([^"]+)"><pre class="tl-run__pre" tabindex="0">/g)];
    expect(boxes).toHaveLength(5);
    expect(new Set(boxes.map((m) => m[1])).size).toBe(5);
  });

  it("marks every roadmap line: today in a today column, the rest in a planned one", () => {
    for (const id of TRACKS) {
      const track = t.roadmap.tracks[id];
      const start = page.indexOf(`id="tl-track-${id}"`);
      const block = page.slice(start, page.indexOf("</section>", start));
      const [today = "", planned = ""] = block.split('data-state="planned"');
      for (const line of track.today) expect(today, line).toContain(`<li>${line.replace(/&/g, "&amp;")}</li>`);
      for (const line of track.planned) expect(planned, line).toContain(`<li>${line.replace(/&/g, "&amp;")}</li>`);
      expect(today).toContain(t.state.today);
      expect(planned).toContain(t.state.planned);
    }
  });

  it("links only to this language's pages and the toolips repository", () => {
    const allowed = [REPO_URL, RELEASES_URL, LICENSE_URL, CHANGELOG_URL, AGENT_SKILL_URL];
    for (const href of hrefs(page)) {
      const ok = allowed.includes(href) || href === `/${lang}` || href.startsWith(`/${lang}#`);
      expect(ok, `${lang}: ${href}`).toBe(true);
    }
    for (const href of hrefs(page).filter((h) => h.includes("#"))) {
      expect(ids(page), href).toContain(href.split("#")[1]);
    }
  });

  it("names its commands in a group with a name, and puts no label on a <pre>", () => {
    expect(page).not.toMatch(/<pre[^>]*aria-label/);
    const groups = [...page.matchAll(/<div class="tl-cmd" role="group" aria-label="([^"]+)"/g)].map((m) => m[1]);
    // The install block and the agent block.
    expect(groups).toHaveLength(2);
    expect(page).toContain(`$ </span>${AGENT_LINE.split(" ").map((w) => `<span class="tl-word">${w}</span>`).join(" ")}`);
  });

  it("hides the prompt of a command from a screen reader", () => {
    const prompts = [...page.matchAll(/<span class="tl-prompt"([^>]*)>/g)];
    // One per recorded run, two in the install block, one in the agent block.
    expect(prompts.length).toBe(Object.keys(SAMPLES).length + 3);
    for (const [, attrs] of prompts) expect(attrs).toContain('aria-hidden="true"');
  });

  it("has no backtick left in its sentences (the output keeps the ones the command line printed)", () => {
    expect(text(page.replace(/<pre[\s\S]*?<\/pre>/g, " "))).not.toContain("`");
  });

  it("has a digit nowhere outside a command, its output, the licence and the checksum name", () => {
    const prose = text(page.replace(/<pre[\s\S]*?<\/pre>/g, " "))
      .replace(LICENSE_NAME, "")
      .replace(/SHA-256/g, "");
    expect(prose).not.toMatch(/\d/);
  });

  it("reads as the product's page, not a test report", () => {
    const prose = text(page.replace(/<pre[\s\S]*?<\/pre>/g, " "));
    // No version in the body, no commit, no "every example runs on", no note about an older site.
    expect(prose).not.toMatch(/\bv\d|[0-9a-f]{7,}|every example|setiap contoh|what happened to|apa yang terjadi pada/i);
    // No accent word set in italic colour inside a heading.
    expect(page).not.toMatch(/<h[1-3][^>]*>[^<]*<(em|i|span class="[^"]*script)/);
  });

  it("has the same structure as the other language", () => {
    const other = html(lang === "en" ? "id" : "en");
    expect(ids(other).sort()).toEqual(ids(page).sort());
    expect(headings(other)).toEqual(headings(page));
    expect(hrefs(other).map((h) => h.replace(/^\/(en|id)/, ""))).toEqual(hrefs(page).map((h) => h.replace(/^\/(en|id)/, "")));
  });

  it("writes its accessible names in the language of the page", () => {
    const labels = (markup: string) => [...markup.matchAll(/aria-label="([^"]*)"/g)].map((m) => m[1] ?? "");
    const mine = labels(page);
    expect(mine.length).toBeGreaterThan(5);
    if (lang === "id") {
      const english = new Set(labels(html("en")));
      for (const label of mine) if (label.includes(" ")) expect(english.has(label), label).toBe(false);
    }
    expect(t.htmlLang).toBe(lang);
  });
});

// What is not built yet is on the page, and always under its "Coming soon" mark. These words name what
// does not exist yet; outside an element marked coming soon (and the one FAQ answer that says the paid plan
// is coming soon) none of them may appear. Words that sell something that does not exist may appear nowhere.
describe.each(LOCALES)("goals on the page (%s)", (lang) => {
  const GOAL = {
    en: /\bapps?\b|web app|hosted|\bcloud\b|\bmcp\b|\bapi\b|paid plan|\bteams?\b|iphone|ipad|\bmac\b/i,
    id: /aplikasi|layanan daring|\bcloud\b|\bmcp\b|\bapi\b|paket berbayar|\btim\b|iphone|ipad|\bmac\b/i,
  } as const;
  const SELLING = {
    en: /sign[ -]?(in|up)|log[ -]?in|checkout|subscri|available now|\$\s?\d|per month|\bpro\b|trial|pre-?order|waitlist/i,
    id: /masuk akun|masuk ke akun|daftar akun|langganan|sudah tersedia|\brp\b|per bulan|\bpro\b|uji coba|pra-?pesan|daftar tunggu/i,
  } as const;
  const t = dictionaries[lang];
  const page = html(lang);
  const COST = t.faq.items.at(-1);

  it("names apps, the web app and the hosted service only inside a planned block", () => {
    const { planned, rest } = split(page);
    expect(text(planned)).toMatch(GOAL[lang]);
    let outside = text(rest);
    if (COST) outside = outside.replace(COST.a, "");
    expect(outside.match(GOAL[lang])).toBeNull();
  });

  it("says in the cost answer that the command line is free and the paid plan is coming soon", () => {
    expect(COST?.a).toMatch(lang === "en" ? /free and open source[\s\S]*paid plan, coming soon/ : /gratis dan sumber terbuka[\s\S]*paket berbayar, segera hadir/);
  });

  it("sells nothing that does not exist: no sign-up, price, trial or waiting list anywhere", () => {
    const everything = [text(page), text(footer(lang)), ...navLinks(t, lang).map((l) => l.label)].join(" ");
    expect(everything.match(SELLING[lang])).toBeNull();
  });

  it("marks the block beyond the terminal as planned, and points to the releases to hear when it ships", () => {
    const { planned } = split(page);
    for (const item of t.roadmap.beyond.items) expect(text(planned)).toContain(item.title);
    expect(planned).toContain(`href="${RELEASES_URL}"`);
  });
});

describe.each(LOCALES)("the header and the footer (%s)", (lang) => {
  const page = html(lang);
  const t = dictionaries[lang];

  it("jump to sections the page has, under their own language", () => {
    const links = navLinks(t, lang);
    expect(links.map((l) => l.key)).toEqual(["runs", "agents", "roadmap", "faq"]);
    for (const link of links) {
      expect(link.href).toBe(`/${lang}#${link.key}`);
      expect(ids(page), link.key).toContain(link.key);
      expect(link.label.length).toBeGreaterThan(0);
    }
  });

  it("has a footer of one named list: the repository, the legal pages, home and efolusi.com", () => {
    const f = footer(lang);
    expect(hrefs(f).sort()).toEqual(
      [REPO_URL, RELEASES_URL, CHANGELOG_URL, LICENSE_URL, `/${lang}/privacy`, `/${lang}/terms`, `/${lang}/data-deletion`, "https://efolusi.com", `/${lang}`].sort(),
    );
    expect(f).toContain(`<nav aria-label="${t.footer.label}">`);
    // No column headings: seven links need none.
    expect(headings(f)).toEqual([]);
  });
});
