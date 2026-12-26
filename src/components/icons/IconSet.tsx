"use client";

// The icons of the site, by name, for every Meridian part on a page.
//
// Meridian's Icon draws a name only under a provider that maps names to markup. Its own provider (IconNames) brings
// every glyph of the package into the page; this one brings only the glyphs the site draws. A name the site does not
// list throws while the page is prerendered, so a missing icon fails the build, not the reader.
//
// Five glyphs are not in Meridian 2.18.0: they are Lucide's (ISC, LICENSE-Lucide.txt beside this file), the set
// Meridian's own icons come from, in the same 24 px grid and stroke.

// @ts-expect-error Icon.js exports the context its IconNames uses; Icon.d.ts of Meridian 2.18.0 does not declare it.
import { iconNamesContext } from "@efolusi/meridian/icons/Icon.js";
import type { ReactNode } from "react";

import { archiveGlyph } from "@efolusi/meridian/icons/archive.js";
import { arrowDownRightGlyph } from "@efolusi/meridian/icons/arrow-down-right.js";
import { arrowRightGlyph } from "@efolusi/meridian/icons/arrow-right.js";
import { arrowUpRightGlyph } from "@efolusi/meridian/icons/arrow-up-right.js";
import { badgeCheckGlyph } from "@efolusi/meridian/icons/badge-check.js";
import { bookOpenGlyph } from "@efolusi/meridian/icons/book-open.js";
import { botGlyph } from "@efolusi/meridian/icons/bot.js";
import { checkGlyph } from "@efolusi/meridian/icons/check.js";
import { chevronDownGlyph } from "@efolusi/meridian/icons/chevron-down.js";
import { chevronRightGlyph } from "@efolusi/meridian/icons/chevron-right.js";
import { circleCheckGlyph } from "@efolusi/meridian/icons/circle-check.js";
import { clockGlyph } from "@efolusi/meridian/icons/clock.js";
import { codeGlyph } from "@efolusi/meridian/icons/code.js";
import { copyGlyph } from "@efolusi/meridian/icons/copy.js";
import { downloadGlyph } from "@efolusi/meridian/icons/download.js";
import { eyeGlyph } from "@efolusi/meridian/icons/eye.js";
import { fileTextGlyph } from "@efolusi/meridian/icons/file-text.js";
import { filesGlyph } from "@efolusi/meridian/icons/files.js";
import { githubGlyph } from "@efolusi/meridian/icons/github.js";
import { globeGlyph } from "@efolusi/meridian/icons/globe.js";
import { hardDriveGlyph } from "@efolusi/meridian/icons/hard-drive.js";
import { imageGlyph } from "@efolusi/meridian/icons/image.js";
import { keyRoundGlyph } from "@efolusi/meridian/icons/key-round.js";
import { laptopGlyph } from "@efolusi/meridian/icons/laptop.js";
import { layersGlyph } from "@efolusi/meridian/icons/layers.js";
import { lockGlyph } from "@efolusi/meridian/icons/lock.js";
import { menuGlyph } from "@efolusi/meridian/icons/menu.js";
import { moonGlyph } from "@efolusi/meridian/icons/moon.js";
import { playGlyph } from "@efolusi/meridian/icons/play.js";
import { plusGlyph } from "@efolusi/meridian/icons/plus.js";
import { qrCodeGlyph } from "@efolusi/meridian/icons/qr-code.js";
import { searchGlyph } from "@efolusi/meridian/icons/search.js";
import { shieldGlyph } from "@efolusi/meridian/icons/shield.js";
import { shieldCheckGlyph } from "@efolusi/meridian/icons/shield-check.js";
import { sunGlyph } from "@efolusi/meridian/icons/sun.js";
import { tableGlyph } from "@efolusi/meridian/icons/table.js";
import { terminalGlyph } from "@efolusi/meridian/icons/terminal.js";
import { uploadGlyph } from "@efolusi/meridian/icons/upload.js";
import { videoGlyph } from "@efolusi/meridian/icons/video.js";

const lucide = (paths: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;

/** Name to markup, for every icon the site draws. */
export const ICONS: Record<string, string> = {
  ...Object.fromEntries(
    [
      archiveGlyph, arrowDownRightGlyph, arrowRightGlyph, arrowUpRightGlyph, badgeCheckGlyph, bookOpenGlyph, botGlyph, checkGlyph,
      chevronDownGlyph, chevronRightGlyph, circleCheckGlyph, clockGlyph, codeGlyph, copyGlyph, downloadGlyph, eyeGlyph, fileTextGlyph, filesGlyph, githubGlyph, globeGlyph,
      hardDriveGlyph, imageGlyph, keyRoundGlyph, laptopGlyph, layersGlyph, lockGlyph, menuGlyph, moonGlyph, playGlyph, plusGlyph,
      qrCodeGlyph, searchGlyph, shieldGlyph, shieldCheckGlyph, sunGlyph, tableGlyph, terminalGlyph, uploadGlyph, videoGlyph,
    ].map((glyph) => [glyph.name, glyph.svg]),
  ),
  "arrow-left-right": lucide('<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>'),
  "file-check": lucide('<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="m9 15 2 2 4-4"/>'),
  languages: lucide('<path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/>'),
  "scroll-text": lucide('<path d="M15 12h-5"/><path d="M15 8h-5"/><path d="M19 17V5a2 2 0 0 0-2-2H4"/><path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3"/>'),
  "user-round": lucide('<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>'),
};

export function IconSet({ children }: { children: ReactNode }) {
  return <iconNamesContext.Provider value={ICONS}>{children}</iconNamesContext.Provider>;
}
