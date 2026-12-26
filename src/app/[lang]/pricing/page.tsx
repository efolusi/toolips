// The pricing page: the free command line, the paid plan that is coming soon, the commercial licence, questions.

import { Badge } from "@efolusi/meridian/display/Badge.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@efolusi/meridian/display/Card.js";
import { Button } from "@efolusi/meridian/forms/Button.js";
import { Icon } from "@efolusi/meridian/icons/Icon.js";
import { FeatureCard, FeatureGrid } from "@efolusi/meridian/marketing/FeatureCard.js";
import { Hero } from "@efolusi/meridian/marketing/Hero.js";
import { Section } from "@efolusi/meridian/marketing/Section.js";
import type { Metadata } from "next";

import { Art } from "~/components/Art";
import { Faq } from "~/components/Faq";
import { Page } from "~/components/Page";
import { rich } from "~/components/Text";
import { COMMERCIAL_LICENSE_URL, RELEASES_URL } from "~/lib/addresses";
import { say } from "~/lib/facts";
import { dictionaries } from "~/lib/i18n";
import { localizedPath } from "~/lib/locale-routing";
import { pageMetadata } from "~/lib/metadata";
import { pageLang, type LangParams } from "~/lib/page-lang";

export async function generateMetadata(props: LangParams): Promise<Metadata> {
  const lang = await pageLang(props);
  return pageMetadata(lang, "/pricing", dictionaries[lang].pricing);
}

export default async function PricingPage(props: LangParams) {
  const lang = await pageLang(props);
  const d = dictionaries[lang];
  const t = d.pricing;
  return (
    <Page lang={lang} path="/pricing">
      <Section tone="band-strong" className="hero-band page-band">
        <Hero
          align="start"
          title={t.h1}
          sub={say(lang, t.lead)}
          visual={
            <div className="hero-pic">
              <Art name="pricing" lang={lang} />
            </div>
          }
        />
      </Section>

      <Section>
        <FeatureGrid className="plans2">
          <FeatureCard
            tone="cocoa"
            icon="terminal"
            title={t.free}
            body={say(lang, t.freeSub)}
            as="h2"
            badge={
              <Badge variant="success" size="page">
                {t.freePrice}
              </Badge>
            }
          >
            <p className="price">{t.freePrice}</p>
            <ul className="plan-list">
              {t.freeItems.map((item) => (
                <li key={item}>
                  <Icon name="check" size={16} />
                  <span>{rich(lang, item)}</span>
                </li>
              ))}
            </ul>
            <Button href={localizedPath(lang, "/download")} shape="pill" size="lg" iconLeft="download">
              {d.chrome.nav.download}
            </Button>
          </FeatureCard>
          <FeatureCard tone="sand" icon="layers" title={t.paid} body={t.paidSub} as="h2" badge={<Badge variant="soon" size="page" lang={lang} />}>
            <ul className="plan-list">
              {t.paidItems.map((item) => (
                <li key={item}>
                  <Icon name="clock" size={16} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <Button href={RELEASES_URL} shape="pill" size="lg" variant="secondary" iconLeft="github">
              {t.watch}
            </Button>
          </FeatureCard>
        </FeatureGrid>
      </Section>

      <Section tone="band">
        <div className="licence-stack">
          <Card size="page">
            <CardHeader>
              <CardTitle as="h2" size="display">
                {t.commercialH}
              </CardTitle>
              <CardDescription>{t.commercialBody}</CardDescription>
            </CardHeader>
            <CardContent>
              <a className="link-arrow" href={COMMERCIAL_LICENSE_URL}>
                {t.commercialLink}
                <Icon name="arrow-up-right" size={16} />
              </a>
            </CardContent>
          </Card>
          <Faq lang={lang} items={t.faq} />
        </div>
      </Section>
    </Page>
  );
}
