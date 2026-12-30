// The one inline script the site writes itself, in <head> of every page before anything paints.
//
// It sets the theme by Meridian's theme contract (`themeInitScript`: the reader's choice, stored by the header's theme
// button as `efolusi-theme` and the `efolusi_theme` cookie, else the system's), so a dark page never flashes light, and marks the document as running JavaScript (`mo-js`), which the stylesheet reads: the catalog's filter bar and
// the phone's "Show all" buttons appear only where they can work, and the section moments start hidden only where a
// script will show them. `m-enter` turns on the hero entrance.
//
// Its sha256 is in STATIC_SCRIPT_HASHES (src/lib/script-hashes.js) for a page rendered per request; a prerendered
// page lists it with its other inline scripts. src/__tests__/prerender.test.ts fails when the two drift.

import { themeInitScript } from "@efolusi/meridian/theme";

export const THEME_SCRIPT = `(function(){document.documentElement.classList.add("mo-js","m-enter")})();${themeInitScript()}`;
