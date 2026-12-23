// The 404 of every URL no page has, one per language, prerendered at build time. The middleware rewrites such a URL
// to the 404 of the reader's language with status 404 (src/middleware.ts), so an unknown URL renders nothing per
// request. It names no address of its own: it stands for every missing URL.

import type { Metadata } from "next";

import { NotFoundView } from "~/components/NotFoundView";
import { dictionaries } from "~/lib/i18n";
import { pageLang, type LangParams } from "~/lib/page-lang";

export async function generateMetadata(props: LangParams): Promise<Metadata> {
  const lang = await pageLang(props);
  const t = dictionaries[lang].notFound;
  return { title: { absolute: t.title }, description: t.lead, robots: { index: false } };
}

export default async function NotFoundPage(props: LangParams) {
  return <NotFoundView lang={await pageLang(props)} />;
}
