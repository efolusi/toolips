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

/** A picture inside InView pulses along its links when it comes into view, and again when pointed at. */
export function Art({ name, lang }: { name: ArtName; lang: Locale }) {
  return <div className="art" dangerouslySetInnerHTML={{ __html: drawing(name, lang, "d") + drawing(name, lang, "m") }} />;
}
