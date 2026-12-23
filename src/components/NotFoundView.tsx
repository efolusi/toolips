// The 404 of a language: where to go instead, in the site's frame.

import { Button } from "@efolusi/meridian/forms/Button.js";
import { Hero } from "@efolusi/meridian/marketing/Hero.js";
import { Section } from "@efolusi/meridian/marketing/Section.js";

import { Page } from "~/components/Page";
import { fill } from "~/lib/fill";
import { dictionaries, type Locale } from "~/lib/i18n";
import { localizedPath } from "~/lib/locale-routing";

export function NotFoundView({ lang }: { lang: Locale }) {
  const t = dictionaries[lang].notFound;
  return (
    <Page lang={lang} path="/not-found">
      <Section tone="band-strong" className="hero-band page-band">
        <Hero
          align="start"
          title={t.h1}
          sub={t.lead}
          actions={
            <>
              <Button href={localizedPath(lang, "/")} shape="pill" size="lg" iconLeft="arrow-right">
                {t.home}
              </Button>
              <Button href={localizedPath(lang, "/tools")} shape="pill" size="lg" variant="secondary" iconLeft="search">
                {t.tools}
              </Button>
            </>
          }
          proof={<span className="nf-code">{fill(t.eyebrow, { code: 404 })}</span>}
        />
      </Section>
    </Page>
  );
}
