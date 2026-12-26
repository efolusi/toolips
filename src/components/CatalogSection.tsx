// The catalog, as the home page and the tools page show it: Meridian's IntegrationGrid with one card per kind of tool
// (src/lib/catalog.json), each tool a list row with its command under the name and a link to its docs page. The grid
// draws the search field, the availability and kind buttons and the polite count; without a script the filter is
// hidden and every tool shows. The whole catalog rises in once as it scrolls into view (Reveal).

import { IntegrationGrid, type IntegrationGroup, type IntegrationItem } from "@efolusi/meridian/marketing/IntegrationGrid.js";
import { Reveal } from "@efolusi/meridian/marketing/Reveal.js";

import { icon } from "~/components/icons/names";
import { KINDS } from "~/lib/catalog";
import { EXPERIMENTAL } from "~/lib/cli";
import { dictionaries, type Locale } from "~/lib/i18n";
import { localizedPath } from "~/lib/locale-routing";

const TONES = ["cocoa", "copper", "sand", "olive"] as const;
/** Tracks of the grid each kind takes: documents, the longest kind, takes two, so its list runs in two columns. */
const SPAN: Record<string, number> = { documents: 2 };

/** The groups and rows of the grid. A kind's last "And many more" row becomes the group's own more row. */
export function catalogItems(lang: Locale) {
  const docs = localizedPath(lang, "/docs");
  const experimental = dictionaries[lang].catalog.experimental;
  const groups: IntegrationGroup[] = KINDS.map((kind, n) => ({
    id: kind.id,
    label: kind.name[lang],
    icon: icon(kind.icon),
    description: kind.line[lang],
    tone: n < TONES.length ? TONES[n] : undefined,
    span: SPAN[kind.id] ?? 1,
    more: kind.tools.some((tool) => tool.more),
  }));
  const items: IntegrationItem[] = KINDS.flatMap((kind) =>
    kind.tools
      .filter((tool) => !tool.more)
      .map((tool) =>
        tool.status === "available"
          ? {
              id: tool.id,
              group: kind.id,
              name: tool.name[lang],
              code: tool.cmd,
              href: `${docs}/${tool.cmd!.split(" ").join("-")}`,
              note: EXPERIMENTAL.includes(tool.cmd!) ? experimental : undefined,
            }
          : { id: tool.id, group: kind.id, name: tool.name[lang], state: "soon" as const },
      ),
  );
  return { groups, items };
}

export function CatalogSection({ lang }: { lang: Locale }) {
  const c = dictionaries[lang].catalog;
  const { groups, items } = catalogItems(lang);
  return (
    <Reveal>
      <IntegrationGrid
        items={items}
        groups={groups}
        label={c.find}
        lang={lang}
        columns={3}
        arrange="side"
        groupStyle="card"
        groupCount
        tile="list"
        filter={{ states: true, tallies: false, count: false, legend: false }}
        labels={{ search: c.find, placeholder: c.findHint, groups: c.kinds, availableNow: c.now, none: c.none, reset: c.showAll }}
      />
    </Reveal>
  );
}
