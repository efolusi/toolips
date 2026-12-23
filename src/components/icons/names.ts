// The names of the icons the site draws: Meridian's glyph names, and the five Lucide glyphs the site adds
// (src/components/icons/IconSet.tsx). `icon` turns a name into what a Meridian part takes; a name that is not drawn
// fails the build when the page is prerendered, and src/__tests__/icons.test.ts checks every name in the words and the
// catalog.

import type { IconName, IconSource } from "@efolusi/meridian/icons/Icon.js";

export const EXTRA_ICONS = ["arrow-left-right", "file-check", "languages", "scroll-text", "user-round"] as const;

export type SiteIcon = IconName | (typeof EXTRA_ICONS)[number];

/** An icon name as a Meridian part takes it. A name from the words or the catalog is a plain string: it is checked by test. */
export function icon(name: SiteIcon | string): IconSource {
  return name as IconSource;
}
