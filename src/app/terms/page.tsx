import type { Metadata } from "next";
import { LegalDocument } from "~/components/LegalDocument";
import { legalMetadata } from "~/lib/legal/pages";
import { requestLocale } from "~/lib/request-locale";

// One route for both languages: the middleware hands the language over in x-locale.
export async function generateMetadata(): Promise<Metadata> {
  return legalMetadata("terms", await requestLocale());
}

export default async function TermsPage() {
  return <LegalDocument page="terms" lang={await requestLocale()} />;
}
