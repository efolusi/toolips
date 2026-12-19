// The note on top of the privacy and terms pages.
//
// Both pages keep the text they were written with, and it describes a hosted
// service that is not available. The note says so first, and where to ask. It
// is in the language of the page; the text below it is English and says so.

import { FlashBanner } from "~/components/FlashBanner";
import { CONTACT_EMAIL } from "~/lib/addresses";
import { dictionaries, type Locale } from "~/lib/i18n";

export function LegalNote({ locale }: { locale: Locale }) {
  const [before, after] = dictionaries[locale].legal.notAvailable.split("{email}");
  return (
    <FlashBanner tone="info">
      {before}
      <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
      {after}
    </FlashBanner>
  );
}
