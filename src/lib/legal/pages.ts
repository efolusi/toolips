import type { Metadata } from "next";
import type { Locale } from "../i18n";
import { localeAlternates } from "../locale-routing";
import { socialMetadata } from "../metadata";
import { composeLegal } from "./base/legal-compose.js";
import { BASE, LEGAL_ROUTES, type LegalBlock, type LegalPage, type LegalSection } from "./part";
import * as en from "./part-en";
import * as id from "./part-id";

/** One legal page as it is shown: the base text and the Toolips part, joined. */
export interface LegalDoc {
  meta: { title: string; description: string };
  title: string;
  /** Company, version and date of the base text. */
  metaLine: string;
  /** The day the page last changed, YYYY-MM-DD: the later of the base text and the toolips part. */
  updated: string;
  contentsHead: string;
  intro: LegalBlock[];
  sections: LegalSection[];
}

const PARTS = { en, id } as const;

function compose(lang: Locale, doc: "terms" | "privacy"): LegalDoc {
  const part = doc === "terms" ? PARTS[lang].termsPart : PARTS[lang].privacyPart;
  return composeLegal(BASE[lang][doc], part) as LegalDoc;
}

function deletion(lang: Locale): LegalDoc {
  const privacy = compose(lang, "privacy");
  const page = PARTS[lang].deletionPage;
  const sections = page.sections.map((sid) => {
    const found = privacy.sections.find((s) => s.id === sid);
    if (!found) throw new Error(`The privacy notice has no section "${sid}"`);
    return found;
  });
  return { ...privacy, meta: page.meta, title: page.title, intro: page.intro, sections };
}

export const LEGAL_DOCS: Record<LegalPage, Record<Locale, LegalDoc>> = {
  terms: { en: compose("en", "terms"), id: compose("id", "terms") },
  privacy: { en: compose("en", "privacy"), id: compose("id", "privacy") },
  "data-deletion": { en: deletion("en"), id: deletion("id") },
};

/** Title, description, the two language versions and the social card of one legal page. */
export function legalMetadata(page: LegalPage, lang: Locale): Metadata {
  const { meta } = LEGAL_DOCS[page][lang];
  const path = LEGAL_ROUTES[page];
  return {
    // Absolute: the title already names Toolips, and the layout template would add it again.
    title: { absolute: meta.title },
    description: meta.description,
    alternates: localeAlternates(lang, path),
    ...socialMetadata(lang, { path, title: meta.title, description: meta.description }),
  };
}
