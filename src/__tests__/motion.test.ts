import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { LOCALES } from "~/lib/i18n";

import { PAGES, renderPage } from "./site-pages";

// The site's motion: no page shows a button that starts or pauses it. Motion that starts by itself comes to rest
// within five seconds on its finished frame and plays again when pointed at or scrolled back to; reduced motion shows
// the finished frame. No page has a moving strip of words (Meridian's Marquee): it was taken off the home page.

const css = readFileSync(fileURLToPath(new URL("../app/site.css", import.meta.url)), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
// A flag such as `--start` in a copy button's command is not a word of the label.
const PLAY_OR_PAUSE = /aria-label="[^"]*(?<![-\w])(pause|play|stop|start|jeda|putar|hentikan|mulai)\b[^"]*"/gi;

describe.each(LOCALES)("no page in %s shows a control that starts or pauses motion", (lang) => {
  it.each(Object.keys(PAGES).map((p) => p || "/"))("%s", async (path) => {
    const html = await renderPage(path === "/" ? "" : path, lang);
    expect(html.match(/<button\b[^>]*>/g)?.filter((tag) => tag.search(PLAY_OR_PAUSE) >= 0) ?? []).toEqual([]);
    expect(html).not.toMatch(/ef-marquee/);
  });
});

describe("the motion of the stylesheet", () => {
  it("has no rule left for the moving strip", () => {
    expect(css).not.toMatch(/marquee/i);
  });

  it("runs no animation for ever: every one ends within five seconds on its finished frame", () => {
    expect(css).not.toMatch(/\binfinite\b/);
    for (const m of css.matchAll(/animation:\s*[\w-]+ ([\d.]+)(ms|s) [^;}]*?(?: ([\d.]+) )?(forwards|both)?[;}]/g)) {
      const seconds = Number(m[1]) / (m[2] === "ms" ? 1000 : 1);
      const times = m[3] ? Number(m[3]) : 1;
      expect(seconds * times, m[0]).toBeLessThan(5);
    }
    expect(css).toContain(".run .flow{animation:flow 2.8s linear 1.75 forwards}");
  });

  it("shows the finished frame under reduced motion", () => {
    expect(css).toContain("@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:1ms!important;animation-iteration-count:1!important;transition-duration:1ms!important}}");
  });

  it("plays a picture again when it is pointed at or scrolled back to", () => {
    const inView = readFileSync(fileURLToPath(new URL("../components/InView.tsx", import.meta.url)), "utf8");
    expect(inView).toMatch(/addEventListener\("pointerenter", replay\)/);
    expect(inView).toMatch(/node\.classList\.remove\("seen"\)/);
  });
});
