// The catalog with its words, as the home page and the tools page show it.

import { Catalog } from "~/components/Catalog";
import { EXPERIMENTAL } from "~/lib/cli";
import { addedIn } from "~/lib/catalog";
import { list, say } from "~/lib/facts";
import { dictionaries, type Locale } from "~/lib/i18n";
import { localizedPath } from "~/lib/locale-routing";

/** The releases the experimental commands came in, each once: the note under the cards names them. */
export function experimentalSince(lang: Locale): string {
  return list(lang, [...new Set(EXPERIMENTAL.map(addedIn))]);
}

export function CatalogSection({ id, lang }: { id: string; lang: Locale }) {
  const c = dictionaries[lang].catalog;
  return (
    <Catalog
      id={id}
      lang={lang}
      docsHref={localizedPath(lang, "/docs")}
      experimental={EXPERIMENTAL}
      words={{
        find: c.find,
        findHint: c.findHint,
        all: c.all,
        now: c.now,
        soon: dictionaries[lang].chrome.soon,
        availability: c.availability,
        kinds: c.kinds,
        none: c.none,
        showAll: c.showAll,
        count: c.count,
        more: c.more,
        shown: c.shown,
        experimental: c.experimental,
        experimentalNote: say(lang, c.experimentalNote, { since: experimentalSince(lang) }),
      }}
    />
  );
}
