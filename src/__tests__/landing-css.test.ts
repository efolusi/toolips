import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { SAMPLES } from "~/lib/cli";

// The rules that keep the page readable on a phone. A browser is not part of the unit tests, so
// each rule a layout depends on is pinned here by its text; the render itself is looked at by hand.
const css = readFileSync(fileURLToPath(new URL("../app/globals.css", import.meta.url)), "utf8");

/** The body of the first rule whose selector is exactly `selector`. */
function rule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|\\n)${escaped} \\{([^}]*)\\}`).exec(css)?.[1] ?? "";
}

/** The text of every `@media (max-width: Npx)` block. */
const below = (px: number) =>
  [...css.matchAll(new RegExp(`@media \\(max-width: ${px}px\\) \\{([\\s\\S]*?)\\n\\}`, "g"))].map((m) => m[1]).join("\n");

describe("commands to type", () => {
  it("break only between words, or after a slash in an address, and hang under the command", () => {
    expect(rule(".tl-word")).toMatch(/white-space: nowrap/);
    const code = rule(".tl-code");
    expect(code).toMatch(/white-space: pre-wrap/);
    expect(code).toMatch(/overflow-wrap: normal/);
    expect(rule(".tl-line")).toMatch(/padding-left: 2ch; text-indent: -2ch;/);
  });

  it("leave the prompt out of a copied command", () => {
    expect(rule(".tl-prompt")).toMatch(/user-select: none/);
  });
});

describe("output", () => {
  it("breaks a long line between words, hanging under its first word, and scrolls only a word wider than the box", () => {
    const pre = rule(".tl-run__pre");
    expect(pre).toMatch(/white-space: pre-wrap;/);
    expect(pre).toMatch(/overflow-wrap: normal;/);
    expect(pre).toMatch(/overflow-x: auto;/);
    // A wrapped command or output line hangs by the width of the prompt, so it never reads as a new line.
    expect(rule(".tl-run__cmd, .tl-run__ln")).toMatch(/padding-left: 2ch; text-indent: -2ch;/);
    // The cover gradients scroll with the content (local); the bands stay on the box (scroll).
    expect(pre.match(/no-repeat local/g)).toHaveLength(2);
    expect(pre.match(/var\(--tl-run-more\), transparent\) (left|right) center \/ 24px 100% no-repeat scroll/g)).toHaveLength(2);
  });

  it("hangs a wrapped output line under its own first word at every indent the recorded output has", () => {
    const indents = new Set(Object.values(SAMPLES).flatMap((run) => run.output.split("\n").map((line) => /^ */.exec(line)?.[0].length ?? 0)));
    indents.delete(0);
    expect(indents.size).toBeGreaterThan(0);
    for (const n of indents) {
      expect(rule(`.tl-run__ln[data-indent="${n}"]`), `indent ${n}`).toMatch(new RegExp(`padding-left: ${n + 2}ch; text-indent: -${n + 2}ch;`));
    }
  });

  it("shows a keyboard where the box is when it takes focus: Meridian's ring, which the site does not turn off", () => {
    const base = readFileSync(createRequire(import.meta.url).resolve("@efolusi/meridian/tokens/base.css"), "utf8");
    const ring = /:where\(([^)]*\([^)]*\))*[^)]*\):focus-visible\{outline:2px solid/.exec(base)?.[0] ?? "";
    expect(ring).toContain('[tabindex]:not([tabindex="-1"])');
    expect(css).toMatch(/import "@efolusi\/meridian\/base\.css"/);
    expect([...css.matchAll(/([^{}\n]*:focus-visible[^{]*)\{([^}]*)\}/g)].map((m) => m[1]!.trim())).toEqual([]);
  });
});

describe("the page on a phone", () => {
  it("turns the middle job round on a wide screen: its output first, then its words", () => {
    expect(rule(".tl-job--flip > .tl-job__text")).toMatch(/order: 2;/);
  });

  it("stacks the hero, the jobs and the agent block below 1020px", () => {
    const block = below(1020);
    expect(block).toMatch(/\.tl-hero__grid \{ grid-template-columns: 1fr; \}/);
    expect(block).toMatch(/\.tl-job, \.tl-job--flip, \.tl-agents__grid \{ grid-template-columns: 1fr; \}/);
    // The turned-round job reads words first again, as the others do.
    expect(block).toMatch(/\.tl-job--flip > \.tl-job__text \{ order: 0; \}/);
  });

  it("stacks the roadmap, the block beyond the terminal and the questions below 900px", () => {
    const block = below(900);
    expect(block).toMatch(/\.tl-track \{ grid-template-columns: 1fr;/);
    expect(block).toMatch(/\.tl-beyond__list \{ grid-template-columns: 1fr; \}/);
    expect(block).toMatch(/\.tl-faq__grid \{ grid-template-columns: 1fr; \}/);
  });

  it("runs the roadmap lines on as sentences below 640px, so the phone page stays short", () => {
    const block = below(640);
    expect(block).toMatch(/\.tl-track li \{ display: inline;/);
    expect(block).toMatch(/\.tl-track li::after \{ content: "\. "; \}/);
  });

  it("uses a 16px gutter and a smaller QR code, three pixels a module, below 640px", () => {
    const block = below(640);
    expect(block).toMatch(/--gutter: 16px;/);
    expect(block).toMatch(/\.tl-qr \{ width: 111px; height: 111px;/);
    expect(rule(".tl-wrap")).toMatch(/padding-inline: var\(--gutter\)/);
  });
});

describe("marks and edges", () => {
  it("draw a planned line with a dashed edge in a colour of 3:1 or more, and today's in text as well as colour", () => {
    expect(rule(".tl-state--planned")).toMatch(/border: 1\.5px dashed var\(--tl-plan-edge\)/);
    expect(rule(".tl-beyond")).toMatch(/dashed var\(--tl-plan-edge\)/);
    expect(css).toMatch(/--tl-plan-edge: #746A55;/);
    expect(css).toMatch(/--tl-plan-edge: #9C9280;/);
  });

  it("give the outlined button and the copy button that same edge", () => {
    expect(rule(".tl-pill--outline")).toMatch(/border-color: var\(--tl-plan-edge\)/);
    expect(rule(".tl-copy__btn")).toMatch(/border: 1px solid var\(--tl-plan-edge\)/);
  });

  it("keep hover styles behind a hover-capable pointer", () => {
    expect(css).toMatch(/@media \(hover: hover\) \{ \.tl-copy__btn:hover/);
    expect(css).toMatch(/@media \(hover: hover\) \{\n {2}\.tl-pill--primary:hover/);
  });
});

describe("class names", () => {
  it("name every class the markup of the page uses, all with the page's own prefix", () => {
    const markup = [
      "../components/Landing.tsx",
      "../components/Inline.tsx",
      "../components/SiteNav.tsx",
      "../components/CopyButton.tsx",
      "../app/not-found.tsx",
    ]
      .map((file) => readFileSync(fileURLToPath(new URL(file, import.meta.url)), "utf8"))
      .join("\n");
    const used = new Set([...markup.matchAll(/className=["{`]+([^"`}]+)/g)].flatMap((m) => (m[1] ?? "").split(/\s+/)));
    const ours = [...used].filter((name) => /^tl-[a-z]/.test(name) && !name.includes("$"));
    expect(ours.length).toBeGreaterThan(30);
    const missing = ours.filter((name) => !new RegExp(`\\.${name}\\b`).test(css));
    expect(missing).toEqual([]);
    // The class prefix the sibling pages share is gone from the page and from the stylesheet.
    expect([...used].filter((name) => name.startsWith("lp-"))).toEqual([]);
    expect(css).not.toMatch(/(^|[^t])\.lp-[a-z]/m);
  });
});

describe("questions", () => {
  it("grow and fade an answer in over 180ms and out over 150ms, on the native <details> alone", () => {
    expect(rule(".tl-faq__item")).toMatch(/interpolate-size: allow-keywords;/);
    const closed = rule(".tl-faq__item::details-content");
    expect(closed).toMatch(/block-size: 0; opacity: 0; overflow: clip;/);
    expect(closed).toMatch(/transition: block-size 150ms var\(--ease-out\), opacity 150ms var\(--ease-out\), content-visibility 150ms allow-discrete;/);
    const open = rule(".tl-faq__item[open]::details-content");
    expect(open).toMatch(/block-size: auto; opacity: 1;/);
    expect(open).toMatch(/transition-duration: 180ms;/);
  });

  it("just open and close with reduced motion", () => {
    const reduced = [...css.matchAll(/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/g)].map((m) => m[1]).join("\n");
    expect(reduced).toMatch(/\.tl-faq__item::details-content, \.tl-faq__item\[open\]::details-content \{ transition: none; \}/);
    expect(reduced).toMatch(/\.tl-faq__icon \{ transition: none; \}/);
  });
});
