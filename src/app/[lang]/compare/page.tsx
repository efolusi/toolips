// The compare page: toolips beside an online converter, row by row, then which one fits which job.

import { Badge } from "@efolusi/meridian/display/Badge.js";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@efolusi/meridian/data/Table.js";
import { Button } from "@efolusi/meridian/forms/Button.js";
import { Icon } from "@efolusi/meridian/icons/Icon.js";
import { FeatureCard, FeatureGrid } from "@efolusi/meridian/marketing/FeatureCard.js";
import { Hero } from "@efolusi/meridian/marketing/Hero.js";
import { Section, SectionHead } from "@efolusi/meridian/marketing/Section.js";
import type { Metadata } from "next";

import { icon } from "~/components/icons/names";
import { Art } from "~/components/Art";
import { Page } from "~/components/Page";
import { rich } from "~/components/Text";
import { dictionaries, type Locale } from "~/lib/i18n";
import { localizedPath } from "~/lib/locale-routing";
import { pageMetadata } from "~/lib/metadata";
import { pageLang, type LangParams } from "~/lib/page-lang";

export async function generateMetadata(props: LangParams): Promise<Metadata> {
  const lang = await pageLang(props);
  return pageMetadata(lang, "/compare", dictionaries[lang].compare);
}

function Cell({ lang, cell }: { lang: Locale; cell: readonly string[] }) {
  const [kind, text = ""] = cell;
  if (kind === "soon") return <Badge variant="soon" size="page" lang={lang} />;
  if (kind === "yes")
    return (
      <span className="yes">
        <Icon name="circle-check" size={16} />
        <span>{rich(lang, text)}</span>
      </span>
    );
  if (kind === "no")
    return (
      <span className="no">
        <Icon name="upload" size={16} />
        <span>{rich(lang, text)}</span>
      </span>
    );
  return <span className="plain">{rich(lang, text)}</span>;
}

export default async function ComparePage(props: LangParams) {
  const lang = await pageLang(props);
  const d = dictionaries[lang];
  const t = d.compare;
  return (
    <Page lang={lang} path="/compare">
      <Section tone="band-strong" className="hero-band page-band">
        <Hero
          align="start"
          title={t.h1}
          sub={t.lead}
          visual={
            <div className="hero-pic">
              <Art name="compare" lang={lang} />
            </div>
          }
        />
      </Section>

      <Section>
        <div className="mx cmp2">
          <Table label={t.h1} aria-label={t.h1} className="stack-table">
            <TableHeader>
              <TableRow>
                <TableHead scope="col">
                  <span className="sr-only">{t.what}</span>
                </TableHead>
                <TableHead scope="col">Toolips</TableHead>
                <TableHead scope="col">{t.online}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {t.rows.map((row) => (
                <TableRow key={row.what}>
                  <TableHead scope="row">{row.what}</TableHead>
                  <TableCell data-h="Toolips">
                    <Cell lang={lang} cell={row.toolips} />
                  </TableCell>
                  <TableCell data-h={t.online}>
                    <Cell lang={lang} cell={row.online} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Section>

      <Section tone="band">
        <SectionHead title={t.whenH} />
        <FeatureGrid>
          {t.when.map((item, k) => (
            <FeatureCard key={item.title} tone={k ? "sand" : "olive"} icon={icon(item.icon)} title={item.title} body={item.body} as="h3" />
          ))}
        </FeatureGrid>
        <div className="close-actions">
          <Button href={localizedPath(lang, "/download")} shape="pill" size="lg" iconLeft="download">
            {d.chrome.nav.download}
          </Button>
          <Button href={`${localizedPath(lang, "/")}#local`} shape="pill" size="lg" variant="secondary" iconLeft="lock">
            {d.home.localH}
          </Button>
        </div>
      </Section>
    </Page>
  );
}

