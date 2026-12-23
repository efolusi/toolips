import { notFound } from "next/navigation";

import { isLocale, type Locale } from "~/lib/i18n";

/** The props Next gives every page under src/app/[lang]. */
export type LangParams = { params: Promise<{ lang: string }> };

/** The language of a page from its address; any other first segment is a 404. */
export async function pageLang({ params }: LangParams): Promise<Locale> {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return lang;
}
