import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// The site's stylesheet: tokens only, every state the design draws, and a page that still works without a script
// or with reduced motion.
const css = readFileSync(fileURLToPath(new URL("../app/site.css", import.meta.url)), "utf8");
const code = css.replace(/\/\*[\s\S]*?\*\//g, "");

describe("the stylesheet", () => {
  it("writes no colour of its own: every colour comes from a Meridian token", () => {
    expect(code.match(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/gi)).toBeNull();
  });

  it("names the properties it animates, never `all`", () => {
    expect(code).not.toMatch(/transition(?:-property)?:\s*all\b/);
  });

  it("brings every motion to rest under reduced motion, and the hero heading never fades in", () => {
    expect(code).toContain("@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:1ms!important;animation-iteration-count:1!important;transition-duration:1ms!important}}");
    expect(code).not.toMatch(/ef-hero__title[^{]*\{[^}]*animation/);
    expect(code).not.toMatch(/ef-hero__sub[^{]*\{[^}]*animation/);
  });

  it("runs the links of a picture for under five seconds, so nothing moves on without a pause control", () => {
    for (const m of code.matchAll(/\.run \.(?:flow|pulse)\{animation:\w+ ([\d.]+)s [^ ]+ ([\d.]+) /g)) {
      expect(Number(m[1]) * Number(m[2])).toBeLessThan(5);
    }
  });

  it("works without a script: the filter bar, the theme switch and the phone's show-all buttons hide, every tool and answer shows", () => {
    expect(code).toContain("html:not(.mo-js) .cat-bar{display:none}");
    expect(code).toContain("html:not(.mo-js) .theme-btn{display:none}");
    expect(code).toContain("html.mo-js .cat-more-btn{display:inline-flex}");
    expect(code).toContain("html.mo-js .cat-cell:not([data-open]) .cat-extra{display:none}");
    expect(code).toContain("html:not(.mo-js) .faq .ef-acc__content[hidden]{display:block}");
  });

  it("says Selesai for Meridian's ToolCall state on the Indonesian page, hiding the English word from every reader", () => {
    expect(code).toContain(':lang(id) .ef-toolcall__state--success{font-size:0;gap:0;visibility:hidden}');
    expect(code).toContain(':lang(id) .ef-toolcall__state--success::after{content:"Selesai";visibility:visible;');
  });

  it("draws the arrow of a question at the size and stroke of round 2, not Meridian's smaller one", () => {
    expect(code).toContain('.faq .ef-acc__chev [data-slot="icon"]{width:var(--icon-lg);height:var(--icon-lg)}');
    expect(code).toContain(".faq .ef-acc__chev svg{width:100%;height:100%;stroke-width:2}");
  });

  it("keeps the dark teal steps of the run cards and the bands in the dark theme", () => {
    expect(code).toMatch(/\[data-theme="dark"\]\{[^}]*--tone-copper-fill:color-mix\(in oklab,var\(--terminal-cyan\) 42%,var\(--sand-950\)\)/);
    expect(code).toMatch(/\[data-theme="dark"\]\{[^}]*--tone-sand-fill:color-mix\(in oklab,var\(--terminal-cyan\) 16%,var\(--surface-card\)\)/);
  });

  it("keeps a flag whole in a terminal, shows the TLS line and the QR command whole, and grows every terminal to its run", () => {
    expect(code).toContain(".ef-term__line{white-space:pre}");
    expect(code).toContain(".wrap-term .ef-term__line{white-space:pre-wrap}");
    expect(code).toContain(".ef-term .ef-term__body{max-height:none!important}");
  });
});

describe("where section headings sit", () => {
  it("centres the uninstall head on its terminal without touching the other two-column sections", () => {
    expect(code).toContain(".uninstall-split{align-items:center}");
    expect(code).toMatch(/\.faq-split\{[^}]*align-items:start/);
  });

  it("stacks the questions and the licence block, and centres no install block", () => {
    expect(code).toMatch(/\.faq-head\{display:grid/);
    expect(code).toMatch(/\.licence-stack\{display:grid/);
    expect(code).not.toContain(".install-c");
    expect(code).toMatch(/\.install-block\{[^}]*justify-items:start/);
  });
});
