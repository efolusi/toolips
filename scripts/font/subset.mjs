// The three faces of the site, cut down from Meridian's files to the part the pages use, so they arrive with the page
// instead of after it: Bricolage Grotesque (headings) from about 200 KB to about 41 KB, JetBrains Mono (commands) from
// about 70 KB to about 26 KB, Figtree (body) from about 27 KB to about 13 KB.
//
// What stays in each:
// - the characters of the English and Indonesian text: printable ASCII, the no-break space, the copyright sign and the
//   middle dot, plus the typographic dashes, quotes, ellipsis, bullet and arrow a later line of copy may bring
//   (CHARACTERS; src/__tests__/site-faces.test.ts fails when the site's text needs one that is missing);
// - every name record, the copyright and the licence (name IDs 0, 13 and 14) among them;
// - no hinting.
// Bricolage Grotesque keeps weight 560 to 700 (--weight-display, semibold, 680, bold); the whole optical-size axis
// (12 to 96), because headings run from 16 px to 76 px and the face changes with size; width 100, the only one used;
// kerning and the numeral, case and locale features.
// JetBrains Mono keeps weight 400 to 700 (regular to bold) and its contextual alternates: they draw the `--` of a flag
// where a part does not turn them off.
// Figtree keeps its whole weight axis: cutting it to 400 to 700 saved under 1 KB and moved advances by rounding;
// kerning, the case, locale and numeral features, and rvrn, which a variable face needs.
//
// The three are under the SIL Open Font License 1.1 with no Reserved Font Name, so a cut may keep its name. Each
// licence is served beside its file (public/fonts/OFL-*.txt, at /fonts/), and each file names it in its name table.
//
// Run: `node scripts/font/subset.mjs` (needs `hb-subset` from HarfBuzz 10 or later on PATH). It writes the three files
// in public/fonts/, where next/font takes them from.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { sfntToWoff2, woff2ToSfnt } from "./woff2.mjs";

const CHARACTERS = "U+0020-007E,U+00A0,U+00A9,U+00B7,U+2013-2014,U+2018-2019,U+201C-201D,U+2022,U+2026,U+2192";
const FACES = [
  { from: "BricolageGrotesque-Variable.woff2", to: "BricolageGrotesque-Latin.woff2", axes: "wght=560:700,wdth=100", features: "kern,ccmp,locl,case,tnum,lnum,pnum" },
  { from: "JetBrainsMono-Variable.woff2", to: "JetBrainsMono-Latin.woff2", axes: "wght=400:700", features: "calt,ccmp,locl,case,zero" },
  { from: "Figtree-Variable.woff2", to: "Figtree-Latin.woff2", axes: "", features: "kern,ccmp,locl,case,tnum,pnum,rvrn" },
];

const root = new URL("../../", import.meta.url);
const work = mkdtempSync(join(tmpdir(), "tl-font-"));
try {
  for (const face of FACES) {
    const full = join(work, "full.ttf");
    const cut = join(work, "cut.ttf");
    writeFileSync(full, woff2ToSfnt(readFileSync(new URL(`node_modules/@efolusi/meridian/assets/fonts/${face.from}`, root))));
    const options = ["--no-hinting", "--name-IDs=*", "--name-languages=*", `--unicodes=${CHARACTERS}`, `--layout-features=${face.features}`];
    if (face.axes) options.push(`--instance=${face.axes}`);
    execFileSync("hb-subset", [full, ...options, `--output-file=${cut}`]);
    const woff2 = sfntToWoff2(readFileSync(cut));
    const target = new URL(`public/fonts/${face.to}`, root);
    writeFileSync(target, woff2);
    console.log(`${target.pathname}: ${woff2.length} bytes`);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
