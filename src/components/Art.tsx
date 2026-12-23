// An isometric picture of the site, drawn by scripts/art/art.mjs (src/lib/art.json): the desktop drawing and the
// phone drawing, one of which the stylesheet shows. Each is markup, so the page's tokens colour it in both themes.

import art from "~/lib/art.json";
import type { Locale } from "~/lib/i18n";

export type ArtName = "local" | "safe" | "agent" | "batch" | "pricing" | "compare" | "docs" | "download";

const DRAWINGS = art as Record<string, string>;

function drawing(name: ArtName, lang: Locale, size: "d" | "m"): string {
  const svg = DRAWINGS[`${name}-${lang}-${size}`];
  if (!svg) throw new Error(`no drawing ${name}-${lang}-${size} in src/lib/art.json`);
  return svg.replace("<svg ", `<svg class="v-${size}" `);
}

/** `run` starts the pulses along the links at once; a picture inside InView gets it when it comes into view. */
export function Art({ name, lang, run = false }: { name: ArtName; lang: Locale; run?: boolean }) {
  return <div className={run ? "art run" : "art"} dangerouslySetInnerHTML={{ __html: drawing(name, lang, "d") + drawing(name, lang, "m") }} />;
}
