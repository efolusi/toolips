import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { EXPERIMENTAL } from "~/lib/cli";
import { dictionaries, LOCALES } from "~/lib/i18n";

import { renderPage } from "./site-pages";

// Details of the page's layout, each with its rule in measurable words. The rendered side of each rule (boxes,
// gaps, focus rings) is measured in a browser by work/business/efolusi/toolips/tools/owner-look-check.mjs.
const css = readFileSync(fileURLToPath(new URL("../app/site.css", import.meta.url)), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** The opening tags of the page's sections (Meridian's Section), in order, without the sections inside them. */
const sections = (html: string) => [...html.matchAll(/<section\b[^>]*\bclass="ef-section\b[^>]*>/g)].map((m) => m[0]);

describe.each(LOCALES)("the home page in %s", (lang) => {
  it("goes from the hero band straight to the catalog, so the join is the section rhythm like every other one", async () => {
    const html = await renderPage("", lang);
    const tags = sections(html);
    const hero = tags.findIndex((tag) => /hero-band/.test(tag));
    expect(hero).toBeGreaterThanOrEqual(0);
    expect(tags[hero + 1]).toMatch(/id="catalog"/);
    // the hero band ends, and the catalog starts at once: no strip or other part stands between them
    expect(html).toContain('</section></div></section><section id="catalog"');
  });

  it("puts each Experimental tag inside its row's link, and nothing after the link", async () => {
    const html = await renderPage("", lang);
    const word = dictionaries[lang].catalog.experimental;
    const rows = [...html.matchAll(/<li class="cat-item[^"]*" data-state="available"[^>]*>([\s\S]*?)<\/li>/g)].map((m) => m[1]!);
    const tagged = rows.filter((row) => row.includes(`>${word}</span>`));
    expect(tagged.length).toBe(EXPERIMENTAL.filter((cmd) => rows.some((row) => row.includes(`<code>${cmd}</code>`))).length);
    expect(tagged.length).toBeGreaterThan(0);
    for (const row of rows) expect(row.trimEnd().endsWith("</a>"), row).toBe(true);
    for (const row of tagged) expect(row).toMatch(/<a\b[^>]*>[\s\S]*<code>[^<]*<\/code><span\b[^>]*\bclass="[^"]*\bcat-flag\b[^"]*"[^>]*>[^<]*<\/span><\/a>$/);
  });
});

describe("the joins between sections", () => {
  it("leave every section its own padding: no rule changes it next to the hero or on the catalog", () => {
    expect(css).not.toMatch(/#catalog/);
    expect(css).not.toMatch(/\.hero-band(?:\.ef-section)?\{/);
    // the one section that sets its own rhythm is the docs hero
    expect([...css.matchAll(/([^{}]+)\{[^}]*--section-y:/g)].map((m) => m[1]!.trim())).toEqual([".docs-hero"]);
  });
});

describe("a row of the catalog", () => {
  it("holds its tag in the hover ground, 16 px (--space-4) below the command", () => {
    expect(css).toMatch(/\.cat-item a,\.cat-row\{[^}]*padding:var\(--space-2\)/);
    expect(css).toContain(".cat-item a .cat-flag{grid-column:2;justify-self:start;margin-block-start:var(--space-4)}");
    expect(css).toMatch(/@media \(hover:hover\)\{\.cat-item a:hover\{background:/);
  });
});

describe("a terminal in a page card", () => {
  it("keeps the card's padding on all four sides and a radius below the card's", () => {
    expect(css).toContain('.ef-card--composed[data-size="page"]>.ef-term{justify-self:stretch;margin-inline:var(--card-spacing)}');
    expect(css).toContain(
      '.ef-card--composed[data-size="page"]:has(>.ef-term),.ef-card--composed[data-size="page"] .ef-card__content:has(>.ef-term){gap:var(--card-spacing)}',
    );
    expect(css).toContain('.ef-card--composed[data-size="page"] .ef-term{border-radius:var(--radius-sm)}');
    // no card rule sets its own gap or a terminal width beside them
    expect(css).not.toMatch(/\.(?:qr-card2|skill-card)[^{]*\{[^}]*gap:/);
    expect(css).not.toMatch(/\.ef-term\{[^}]*width:100%/);
  });
});

describe("a field with an input inside", () => {
  it("draws one focus ring, on the field: the input inside shows none", () => {
    const fields = [...css.matchAll(/([.\w-]+):focus-within\{[^}]*--focus-ring/g)].map((m) => m[1]!);
    expect(fields.sort()).toEqual([".cat-field", ".docs-search__field"]);
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selectors: m[1]!.split(",").map((x) => x.trim()), body: m[2]! }));
    for (const field of fields) {
      expect(rules.some((r) => r.selectors.includes(`${field} input:focus-visible`) && r.body === "box-shadow:none;outline:none"), field).toBe(true);
      expect(rules.some((r) => r.selectors.includes(`${field} input`) && /outline:none/.test(r.body)), field).toBe(true);
    }
    // one line, as on Meridian's own fields (2.20.1): the border takes the ring colour and a flush 1px ring sits on it
    for (const field of fields) {
      expect(rules.some((r) => r.selectors.includes(`${field}:focus-within`) && r.body === "border-color:var(--focus-ring-color);box-shadow:var(--focus-ring-field)"), field).toBe(true);
    }
    expect(rules.filter((r) => r.selectors.some((x) => /:focus-within$/.test(x)) && /--focus-ring/.test(r.body)).every((r) => /box-shadow:var\(--focus-ring-field\)/.test(r.body))).toBe(true);
    // every other element takes Meridian's one ring: the site draws no ring of its own
    expect(css).not.toMatch(/(^|\n|,)[^{}\n]*:focus-visible\{[^}]*box-shadow:var\(--focus-ring\)/);
  });
});

describe("a group of cards", () => {
  it("draws a lone card as a box as wide as a card of a full group, never the full row", () => {
    // the catalog's columns are fixed counts, so a card left alone by a filter keeps one column's width
    expect(css).toContain(".cat-grid.ef-feature-grid{grid-template-columns:repeat(3,minmax(0,1fr));");
    expect(css).toContain("@media (max-width:1100px){.cat-grid.ef-feature-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}");
    // a long card spans two columns only in the three-column grid, and only while no filter narrows the catalog
    const spans = [...css.matchAll(/([^{}]+)\{grid-column:span \d+\}/g)].map((m) => m[1]!.trim());
    expect(spans).toEqual([".cat-grid:not(.is-narrowed) .cat-cell[data-long]"]);
    expect(css).toMatch(/@media \(min-width:1101px\)\{\s*\.cat-grid:not\(\.is-narrowed\) \.cat-cell\[data-long\]\{grid-column:span 2\}/);
  });

  it("makes each card as tall as its content: none stretches to the tallest of its row", () => {
    // A Coming soon row: the name wraps, the badge stays at the end of its row and never drops under the icon.
    expect(css).toMatch(/\.cat-soon\{display:grid;grid-template-columns:minmax\(0,1fr\) auto;/);
    expect(css).toMatch(/\.cat-grid\.ef-feature-grid\{[^}]*align-items:start\}/);
    expect(css).not.toMatch(/\.cat-cell[^{}]*\{[^}]*height:100%/);
  });

  it.each(LOCALES)("marks the two long kinds, and only those, in the page (%s)", async (lang) => {
    const cells = [...(await renderPage("", lang)).matchAll(/<div\b[^>]*\bclass="cat-cell"[^>]*>/g)].map((m) => m[0]);
    expect(cells.length).toBeGreaterThan(2);
    expect(cells.filter((tag) => /\sdata-long=/.test(tag)).map((tag) => /data-kind="([a-z]+)"/.exec(tag)?.[1])).toEqual(["documents", "data"]);
  });
});

describe("a terminal", () => {
  it("shows its text before any motion or script: no rule hides a terminal or its lines", () => {
    const hidden = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => /ef-term|stage-term|json-term|safe-steps/.test(m[1]!) && /(?:^|;)(?:opacity:0|visibility:hidden|display:none)/.test(m[2]!));
    expect(hidden.map((m) => m[1]!.trim())).toEqual([]);
    expect(/@keyframes line-read\{([^@]*?)\}\}/.exec(css)?.[1]).not.toMatch(/opacity/);
  });
});

describe("a command to copy", () => {
  it("shows whole: it wraps where the field is narrower than the line, and the field grows", () => {
    expect(css).toMatch(/\n\.ef-copyfield__box\{height:auto;min-height:var\(--control-h-md\)\}/);
    expect(css).toMatch(/\n\.ef-copyfield__value\{[^}]*white-space:normal;overflow-wrap:anywhere\}/);
  });

  it("stands under the text and the picture of the download page from 1024 px, on a row wide enough for one line", () => {
    expect(css).toContain(".install-band .ef-copyfield{max-width:46rem}");
    expect(css).toMatch(/@media \(min-width:1024px\)\{\.install-band [^@]*\.ef-hero__proof\{grid-column:1 \/ -1;/);
  });
});
