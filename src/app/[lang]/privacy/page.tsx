// The privacy page: the shared Efolusi legal text with the toolips part, unchanged, in the site's frame.

import type { Metadata } from "next";

import { LegalDocument } from "~/components/LegalDocument";
import { legalMetadata } from "~/lib/legal/pages";
import { pageLang, type LangParams } from "~/lib/page-lang";

export async function generateMetadata(props: LangParams): Promise<Metadata> {
  return legalMetadata("privacy", await pageLang(props));
}

export default async function PrivacyPage(props: LangParams) {
  return <LegalDocument page="privacy" lang={await pageLang(props)} />;
}
